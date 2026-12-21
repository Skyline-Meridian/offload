'use server'

import { z } from 'zod'

import { DomainError } from '@/lib/errors'
import type { FormState } from '@/lib/form-state'
import { formToObject } from '@/lib/form-state'
import { messages } from '@/lib/messages'
import { inapplicableFieldErrors, organisationSchema } from '@/lib/validation/organisation'
import {
  idSchema,
  reasonSchema,
  referenceListSchema,
  referenceLists,
  settingsSchema,
  staffInviteSchema,
  staffRoles,
  staffUpdateSchema,
  staffUserEditSchema,
  termsVersionSchema,
} from '@/lib/validation/staff'
import { parseUserFilters, userFiltersToParams } from '@/lib/validation/staff-filters'
import { audit } from '@/server/audit'
import { db } from '@/server/db'
import { enqueue } from '@/server/outbox'
import { parseForm, runStaff } from '@/server/staff-action'
import { reactivateUser, suspendUser } from '@/server/services/accounts/suspend'
import {
  deleteStaffMember,
  deleteUserAsStaff,
  inviteStaff,
  promoteToStaff,
  removeFromStaff,
  resendInvite,
  updateStaff,
} from '@/server/services/accounts/staff'
import { removeManager } from '@/server/services/admin/organisations'
import { removeGuest } from '@/server/services/newsletter/guests'
import { saveReferenceList } from '@/server/services/admin/reference'
import { publishTermsVersion, saveSettings } from '@/server/services/admin/settings'
import { sendPasswordResetLink, updateUserAsStaff } from '@/server/services/admin/users'
import { closeOfferForViolation } from '@/server/services/offers'
import {
  deleteOrganisation,
  republishOrganisation,
  unpublishOrganisation,
} from '@/server/services/organisations/lifecycle'
import * as update from '@/server/services/organisations/update'
import { bustOrganisation } from '@/server/cache'
import { approveRequest, bulkApprove, decideChange, reject, revokeUser } from '@/server/services/verification/decide'

const withId = <K extends string>(key: K) => z.object({ [key]: idSchema } as { [P in K]: typeof idSchema })

// ─── Verification ───────────────────────────────────────────────────────

export async function approveRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('requestId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'verification.review',
    (viewer) => approveRequest(viewer.user.id, parsed.data.requestId as string),
    'Approved.',
  )
}

export async function rejectRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('requestId').extend({ reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'verification.review',
    (viewer) => reject(viewer.user.id, parsed.data.requestId as string, parsed.data.reason),
    'Rejected. The person was told why.',
  )
}

export async function bulkApproveAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const ids = formData.getAll('requestIds').map(String)
  if (ids.length === 0) return { status: 'error', message: 'Select at least one item.' }
  let failed: string[] = []
  const result = await runStaff(
    'verification.review',
    async (viewer) => {
      const results = await bulkApprove(viewer.user.id, ids)
      failed = results.filter((r) => !r.ok).map((r) => r.error ?? 'Failed')
    },
    `Approved ${ids.length}.`,
  )
  if (result.status === 'ok' && failed.length > 0) {
    return {
      status: 'error',
      message: `Approved ${ids.length - failed.length} of ${ids.length}. Not approved: ${[...new Set(failed)].join(' ')}`,
    }
  }
  return result
}

export async function revokeUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend({ reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'verification.review',
    (viewer) => revokeUser(viewer.user.id, parsed.data.userId as string, parsed.data.reason),
    'Verification withdrawn.',
  )
}

export async function decideChangeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const approve = formData.get('decision') === 'approve'
  const parsed = parseForm(withId('changeId').extend({ reason: z.string().optional() }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'verification.review',
    (viewer) => decideChange(viewer.user.id, parsed.data.changeId as string, approve, parsed.data.reason),
    approve ? 'Change approved.' : 'Change rejected.',
  )
}

// ─── Users ──────────────────────────────────────────────────────────────

export async function updateUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend(staffUserEditSchema.shape), formData, {
    nationalities: formData.getAll('nationalities').map(String).filter(Boolean),
  })
  if (!parsed.ok) return parsed.state
  const { userId, ...fields } = parsed.data as { userId: string } & z.output<typeof staffUserEditSchema>
  return runStaff('users.edit', () => updateUserAsStaff(userId, fields))
}

export async function suspendUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend({ reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'users.suspend',
    () => suspendUser(parsed.data.userId as string, parsed.data.reason),
    'Account suspended.',
  )
}

export async function reactivateUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('users.suspend', () => reactivateUser(parsed.data.userId as string), 'Account reactivated.')
}

export async function deleteUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    withId('userId').extend({ confirmation: z.literal('DELETE', 'Type DELETE to confirm.') }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  return runStaff(
    'users.delete',
    (viewer) => deleteUserAsStaff(viewer.user.id, parsed.data.userId as string),
    'Account deleted.',
  )
}

export async function sendResetLinkAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('users.edit', () => sendPasswordResetLink(parsed.data.userId as string), 'Reset link sent.')
}

/** Removes a newsletter guest on request: hidden from the list and unsubscribed in Kit. */
export async function removeNewsletterGuestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('guestId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('users.delete', () => removeGuest(parsed.data.guestId as string), 'The person was removed.')
}

/** Queues a CSV of the users list with the filters on screen. The file is announced by a notification (ADM-7.6). */
export async function exportUsersAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const params: Record<string, string> = {}
  for (const [key, value] of formData.entries()) if (typeof value === 'string') params[key] = value
  const filters = userFiltersToParams(parseUserFilters(params))
  return runStaff(
    'users.export',
    async (viewer) => {
      await db.$transaction(async (tx) => {
        await enqueue(tx, 'export.users-csv', { requestedById: viewer.user.id, filters })
        await audit(tx, {
          action: 'users.export-requested',
          subjectType: 'User',
          subjectId: viewer.user.id,
          data: { filters: JSON.stringify(filters) },
        })
      })
    },
    'The export is being prepared. You will get a notification with the link.',
  )
}

// ─── Organisations ──────────────────────────────────────────────────────

export async function saveOrganisationAsStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = idSchema.safeParse(formData.get('organisationId'))
  if (!id.success) return { status: 'error', message: messages.genericError }
  const organisation = await db.organisation.findFirst({
    where: { id: id.data, deletedAt: null },
    select: { type: true },
  })
  if (!organisation) return { status: 'error', message: 'Organisation not found.' }
  const type = organisation.type
  const raw = { ...formToObject(formData), leagueIds: formData.getAll('leagueIds') }
  const inapplicable = inapplicableFieldErrors(type, raw)
  if (Object.keys(inapplicable).length > 0) return { status: 'error', fieldErrors: inapplicable }
  const parsed = organisationSchema(type).safeParse(raw)
  if (!parsed.success)
    return { status: 'error', fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> }
  return runStaff('organisations.edit', async (viewer) => {
    await update.updateOrganisation(viewer.user.id, id.data, type, parsed.data, { asStaff: true })
    bustOrganisation(id.data)
  })
}

export async function removeManagerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('organisationId').extend({ userId: idSchema, reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'organisations.removeManager',
    () => removeManager(parsed.data.organisationId as string, parsed.data.userId as string, parsed.data.reason),
    'Manager removed.',
  )
}

export async function unpublishOrganisationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('organisationId').extend({ reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'organisations.unpublish',
    () => unpublishOrganisation(parsed.data.organisationId as string, parsed.data.reason),
    'Organisation unpublished. Its subscription is paused.',
  )
}

export async function republishOrganisationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('organisationId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'organisations.unpublish',
    () => republishOrganisation(parsed.data.organisationId as string),
    'Organisation published again.',
  )
}

export async function deleteOrganisationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    withId('organisationId').extend({
      confirmation: z.literal('DELETE', 'Type DELETE to confirm.'),
      reason: reasonSchema,
    }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  return runStaff(
    'organisations.delete',
    async () => {
      const org = await db.organisation.findUnique({
        where: { id: parsed.data.organisationId as string },
        select: { status: true },
      })
      if (org?.status === 'PUBLISHED')
        throw new DomainError('bad-state', 'Unpublish the organisation before deleting it.')
      await deleteOrganisation(parsed.data.organisationId as string)
    },
    'Organisation deleted.',
  )
}

// ─── Offers ─────────────────────────────────────────────────────────────

export async function closeOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('offerId').extend({ reason: reasonSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'offers.moderate',
    (viewer) => closeOfferForViolation(viewer.user.id, parsed.data.offerId as string, parsed.data.reason),
    'Offer closed. The managers were told.',
  )
}

// ─── Staff accounts ─────────────────────────────────────────────────────

export async function inviteStaffAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(staffInviteSchema, formData)
  if (!parsed.ok) return parsed.state
  return runStaff('staff.manage', (viewer) => inviteStaff(viewer.user.id, parsed.data), 'Invitation sent.')
}

export async function resendInviteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('staff.manage', () => resendInvite(parsed.data.userId as string), 'Invitation sent again.')
}

const roleField = z.enum(staffRoles, 'Choose a role.')

export async function promoteToStaffAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend({ role: roleField }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'users.changeRole',
    () => promoteToStaff(parsed.data.userId as string, parsed.data.role),
    'The user is now staff.',
  )
}

export async function updateStaffAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend(staffUpdateSchema.shape), formData)
  if (!parsed.ok) return parsed.state
  const { userId, ...fields } = parsed.data as { userId: string } & z.output<typeof staffUpdateSchema>
  return runStaff('staff.manage', (viewer) => updateStaff(viewer.user.id, userId, fields), 'Saved.')
}

export async function removeFromStaffAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend({ confirmEmail: z.string().trim() }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'users.changeRole',
    () => removeFromStaff(parsed.data.userId as string, parsed.data.confirmEmail),
    'Done.',
  )
}

/** An Administrator deletes a staff account for good (the alternative to suspending it). The email is typed to confirm. */
export async function deleteStaffAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('userId').extend({ confirmEmail: z.string().trim() }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'staff.manage',
    (viewer) => deleteStaffMember(viewer.user.id, parsed.data.userId as string, parsed.data.confirmEmail),
    'Staff account deleted.',
  )
}

// ─── Settings and reference data ────────────────────────────────────────

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(settingsSchema, formData)
  if (!parsed.ok) return parsed.state
  return runStaff('settings.manage', () => saveSettings(parsed.data))
}

export async function publishTermsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(termsVersionSchema, formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'settings.manage',
    () => publishTermsVersion(parsed.data.version),
    'New terms version published. Everyone will be asked to accept it.',
  )
}

/** Saves one whole list: the order of the entries, the active and retired ones, and the new ones. */
export async function saveReferenceListAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const list = z.enum(referenceLists).safeParse(formData.get('list'))
  if (!list.success) return { status: 'error', message: messages.genericError }
  let payload: unknown
  try {
    payload = JSON.parse(String(formData.get('payload') ?? ''))
  } catch {
    return { status: 'error', message: messages.genericError }
  }
  const parsed = referenceListSchema.safeParse(payload)
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? messages.genericError }
  return runStaff('reference.manage', () => saveReferenceList(list.data, parsed.data), 'Saved.')
}
