import 'server-only'

import { z } from 'zod'

import { DomainError } from '@/lib/errors'
import { routes } from '@/lib/routes'
import { BULK_MAX, reasonSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { bustOrganisation } from '@/server/cache'
import { db, type Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { notify } from '@/server/notify'
import { notifyRealtime } from '@/server/realtime-notify'
import { unpublishOrganisation } from '@/server/services/organisations/lifecycle'
import { assertNotLastVerifiedManager } from '@/server/services/organisations/members'
import { uniqueSlug } from '@/server/services/organisations/slug'
import { listPlayer, unlistPlayer } from '@/server/services/players/listing'

type Outcome = 'approved' | 'not approved' | 'withdrawn'

/** One email and one in-app notification to a person about a decision. The reason is the staff member's text. */
async function tell(
  tx: Tx,
  userIds: string[],
  input: { notificationType: string; subjectName: string; outcome: Outcome; reason?: string; linkPath: string },
): Promise<void> {
  if (userIds.length === 0) return
  await notify(tx, { userIds, type: input.notificationType, linkPath: input.linkPath, subjectName: input.subjectName })
  const users = await tx.user.findMany({
    where: { id: { in: userIds }, status: 'ACTIVE' },
    select: { id: true, email: true, firstName: true },
  })
  for (const user of users) {
    await sendEmail(tx, {
      type: 'verification.decided',
      to: user.email,
      userId: user.id,
      variables: {
        firstName: user.firstName ?? 'there',
        subjectName: input.subjectName,
        outcome: input.outcome,
        reason: input.reason ?? '',
        link: `${env.APP_URL}${input.linkPath}`,
      },
    })
  }
}

async function loadPending(tx: Tx, requestId: string, subject: 'PLAYER' | 'MANAGER' | 'ORGANISATION' | null) {
  const request = await tx.verificationRequest.findUnique({
    where: { id: requestId },
    include: {
      organisation: { select: { id: true, name: true, status: true, type: true } },
      user: { select: { id: true, firstName: true, lastName: true, role: true } },
    },
  })
  if (!request || (subject && request.subject !== subject))
    throw new DomainError('not-found', 'This request was not found.')
  if (request.status !== 'PENDING') throw new DomainError('already-decided', 'This request has already been decided.')
  return request
}

function personName(user: { firstName: string | null; lastName: string | null } | null): string {
  return [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Your profile'
}

export async function approvePlayer(staffId: string, requestId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const request = await loadPending(tx, requestId, 'PLAYER')
    if (!request.userId) throw new DomainError('not-found', 'This request was not found.')
    const now = new Date()
    await tx.verificationRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', decidedAt: now, decidedById: staffId },
    })
    await tx.user.update({
      where: { id: request.userId },
      data: { documentStatus: 'VERIFIED', documentDecidedAt: now, documentDecidedById: staffId },
    })
    await listPlayer(tx, request.userId)
    await tell(tx, [request.userId], {
      notificationType: 'verification.approved',
      subjectName: 'Your identity',
      outcome: 'approved',
      linkPath: routes.profile,
    })
    await audit(tx, {
      action: 'verification.approved',
      subjectType: 'VerificationRequest',
      subjectId: requestId,
      relatedUserIds: [request.userId],
      data: { subject: 'PLAYER' },
    })
  })
}

export async function approveManager(staffId: string, requestId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const request = await loadPending(tx, requestId, 'MANAGER')
    if (!request.userId) throw new DomainError('not-found', 'This request was not found.')
    const now = new Date()
    if (request.membershipId) {
      const member = await tx.organisationMember.findUnique({
        where: { id: request.membershipId },
        select: { status: true },
      })
      if (member && member.status !== 'PENDING' && member.status !== 'ACTIVE') {
        throw new DomainError('bad-membership', 'This manager no longer has a pending link to the organisation.')
      }
      await tx.organisationMember.update({
        where: { id: request.membershipId },
        data: { status: 'ACTIVE', decidedAt: now, decidedById: staffId, reason: null },
      })
    }
    await tx.verificationRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', decidedAt: now, decidedById: staffId },
    })
    await tx.user.update({
      where: { id: request.userId },
      data: { documentStatus: 'VERIFIED', documentDecidedAt: now, documentDecidedById: staffId },
    })
    await notifyRealtime(tx, { type: 'membership.changed', userId: request.userId })
    await tell(tx, [request.userId], {
      notificationType: 'verification.approved',
      subjectName: request.organisation?.name ?? 'Your identity',
      outcome: 'approved',
      linkPath: routes.myOrganisation,
    })
    await audit(tx, {
      action: 'verification.approved',
      subjectType: 'VerificationRequest',
      subjectId: requestId,
      relatedUserIds: [request.userId],
      relatedOrgId: request.organisationId,
      data: { subject: 'MANAGER', isClaim: request.isClaim },
    })
  })
}

export async function approveOrganisation(staffId: string, requestId: string): Promise<void> {
  const organisationId = await db.$transaction(async (tx) => {
    const request = await loadPending(tx, requestId, 'ORGANISATION')
    if (!request.organisation) throw new DomainError('not-found', 'This request was not found.')
    const now = new Date()
    await tx.verificationRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', decidedAt: now, decidedById: staffId },
    })
    await tx.organisation.update({
      where: { id: request.organisation.id },
      data: { status: 'PUBLISHED', publishedAt: now, statusReason: null, statusChangedById: staffId },
    })
    const members = await tx.organisationMember.findMany({
      where: {
        organisationId: request.organisation.id,
        status: { in: ['PENDING', 'ACTIVE'] },
        user: { status: 'ACTIVE' },
      },
      select: { userId: true },
    })
    await tell(
      tx,
      members.map((m) => m.userId),
      {
        notificationType: 'organisation.approved',
        subjectName: request.organisation.name,
        outcome: 'approved',
        linkPath: routes.myOrganisation,
      },
    )
    await audit(tx, {
      action: 'verification.approved',
      subjectType: 'VerificationRequest',
      subjectId: requestId,
      relatedOrgId: request.organisation.id,
      data: { subject: 'ORGANISATION' },
    })
    return request.organisation.id
  })
  bustOrganisation(organisationId)
}

/** Rejects any pending request. The reason is required and goes to the person (ADM-6.7). */
export async function reject(staffId: string, requestId: string, reason: string): Promise<void> {
  const text = reasonSchema.parse(reason)
  const organisationId = await db.$transaction(async (tx) => {
    const request = await loadPending(tx, requestId, null)
    const now = new Date()
    await tx.verificationRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED', decidedAt: now, decidedById: staffId, reason: text },
    })

    if (request.subject === 'ORGANISATION' && request.organisation) {
      await tx.organisation.update({
        where: { id: request.organisation.id },
        data: { status: 'REJECTED', statusReason: text, statusChangedById: staffId },
      })
      const members = await tx.organisationMember.findMany({
        where: {
          organisationId: request.organisation.id,
          status: { in: ['PENDING', 'ACTIVE'] },
          user: { status: 'ACTIVE' },
        },
        select: { userId: true },
      })
      await tell(
        tx,
        members.map((m) => m.userId),
        {
          notificationType: 'organisation.rejected',
          subjectName: request.organisation.name,
          outcome: 'not approved',
          reason: text,
          linkPath: routes.myOrganisation,
        },
      )
    } else if (request.userId) {
      await tx.user.update({
        where: { id: request.userId },
        data: { documentStatus: 'REJECTED', documentDecidedAt: now, documentDecidedById: staffId },
      })
      if (request.subject === 'MANAGER' && request.isClaim && request.membershipId) {
        await tx.organisationMember.update({
          where: { id: request.membershipId },
          data: { status: 'REJECTED', decidedAt: now, decidedById: staffId, reason: text },
        })
        await notifyRealtime(tx, { type: 'membership.changed', userId: request.userId })
      }
      await tell(tx, [request.userId], {
        notificationType: 'verification.rejected',
        subjectName:
          request.subject === 'MANAGER' ? (request.organisation?.name ?? 'Your identity') : personName(request.user),
        outcome: 'not approved',
        reason: text,
        linkPath: request.subject === 'MANAGER' ? routes.myOrganisation : routes.profile,
      })
    }
    await audit(tx, {
      action: 'verification.rejected',
      subjectType: 'VerificationRequest',
      subjectId: requestId,
      relatedUserIds: request.userId ? [request.userId] : [],
      relatedOrgId: request.organisationId,
      data: { subject: request.subject, reason: text },
    })
    return request.subject === 'ORGANISATION' ? (request.organisationId ?? null) : null
  })
  if (organisationId) bustOrganisation(organisationId)
}

/** A verified player or manager is no longer verified (ADM-6.8). */
export async function revokeUser(staffId: string, userId: string, reason: string): Promise<void> {
  const text = reasonSchema.parse(reason)
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, documentStatus: true },
    })
    if (!user || (user.role !== 'PLAYER' && user.role !== 'MANAGER'))
      throw new DomainError('not-found', 'This user was not found.')
    if (user.documentStatus !== 'VERIFIED') throw new DomainError('bad-state', 'This user is not verified.')

    let organisationId: string | null = null
    if (user.role === 'MANAGER') {
      const member = await tx.organisationMember.findFirst({
        where: { userId, status: 'ACTIVE' },
        select: { id: true, organisationId: true },
      })
      if (member) {
        await assertNotLastVerifiedManager(tx, member.organisationId, userId)
        await tx.organisationMember.update({
          where: { id: member.id },
          data: { status: 'REMOVED', decidedAt: new Date(), decidedById: staffId, reason: text },
        })
        organisationId = member.organisationId
      }
    } else {
      await unlistPlayer(tx, userId)
    }
    await tx.user.update({
      where: { id: userId },
      data: { documentStatus: 'REVOKED', documentDecidedAt: new Date(), documentDecidedById: staffId },
    })
    const latest = await tx.verificationRequest.findFirst({
      where: { userId, subject: user.role === 'PLAYER' ? 'PLAYER' : 'MANAGER', status: 'APPROVED' },
      orderBy: { decidedAt: 'desc' },
      select: { id: true },
    })
    if (latest)
      await tx.verificationRequest.update({ where: { id: latest.id }, data: { status: 'REVOKED', reason: text } })
    await notifyRealtime(tx, { type: 'membership.changed', userId })
    await tell(tx, [userId], {
      notificationType: 'verification.rejected',
      subjectName: 'Your identity',
      outcome: 'withdrawn',
      reason: text,
      linkPath: routes.verification,
    })
    await audit(tx, {
      action: 'verification.revoked',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      relatedOrgId: organisationId,
      data: { reason: text },
    })
  })
}

const changeSchema = z.object({
  name: z.string().optional(),
  country: z.string().length(2).optional(),
  registrationNumber: z.string().nullable().optional(),
  documentFileId: z.string().nullable().optional(),
})

/** Applies or discards a change request of an organisation (03 section 8). A new name gets a new address; the old one redirects. */
export async function decideChange(
  staffId: string,
  changeRequestId: string,
  approve: boolean,
  reason?: string,
): Promise<void> {
  const text = approve ? undefined : reasonSchema.parse(reason ?? '')
  const organisationId = await db.$transaction(async (tx) => {
    const change = await tx.organisationChangeRequest.findUnique({
      where: { id: changeRequestId },
      include: { organisation: true },
    })
    if (!change) throw new DomainError('not-found', 'This change was not found.')
    if (change.status !== 'PENDING') throw new DomainError('already-decided', 'This change has already been decided.')
    const now = new Date()
    const org = change.organisation
    const managers = await tx.organisationMember.findMany({
      where: { organisationId: org.id, status: 'ACTIVE', user: { status: 'ACTIVE' } },
      select: { userId: true },
    })

    if (approve) {
      const values = changeSchema.parse(change.changes)
      const data: Record<string, unknown> = {}
      if (values.name !== undefined && values.name !== org.name) {
        data.name = values.name
        const slug = await uniqueSlug(tx, org.type, values.name, org.id)
        if (slug !== org.slug) {
          data.slug = slug
          await tx.organisationSlugRedirect.upsert({
            where: { oldSlug: org.slug },
            create: { oldSlug: org.slug, organisationId: org.id },
            update: { organisationId: org.id },
          })
        }
      }
      if (values.country !== undefined) data.country = values.country
      if (values.registrationNumber !== undefined) data.registrationNumber = values.registrationNumber
      if (values.documentFileId !== undefined) data.documentFileId = values.documentFileId
      await tx.organisation.update({ where: { id: org.id }, data })
    }
    await tx.organisationChangeRequest.update({
      where: { id: changeRequestId },
      data: { status: approve ? 'APPROVED' : 'REJECTED', decidedAt: now, decidedById: staffId, reason: text ?? null },
    })
    await tell(
      tx,
      managers.map((m) => m.userId),
      {
        notificationType: approve ? 'verification.approved' : 'verification.rejected',
        subjectName: org.name,
        outcome: approve ? 'approved' : 'not approved',
        reason: text,
        linkPath: routes.myOrganisation,
      },
    )
    await audit(tx, {
      action: approve ? 'organisation.change-approved' : 'organisation.change-rejected',
      subjectType: 'OrganisationChangeRequest',
      subjectId: changeRequestId,
      relatedOrgId: org.id,
      data: { fields: Object.keys(change.changes as Record<string, unknown>).join(','), reason: text },
    })
    return org.id
  })
  bustOrganisation(organisationId)
}

/** Approves one request, whatever its subject. */
export async function approveRequest(staffId: string, requestId: string): Promise<void> {
  const request = await db.verificationRequest.findUnique({ where: { id: requestId }, select: { subject: true } })
  if (!request) throw new DomainError('not-found', 'This request was not found.')
  if (request.subject === 'PLAYER') await approvePlayer(staffId, requestId)
  else if (request.subject === 'MANAGER') await approveManager(staffId, requestId)
  else await approveOrganisation(staffId, requestId)
}

export type BulkResult = { id: string; ok: boolean; error?: string }

/** Approves up to 50 requests, each in its own transaction, and reports each one (ADM-6.9). There is no bulk reject. */
export async function bulkApprove(staffId: string, requestIds: string[]): Promise<BulkResult[]> {
  const ids = z.array(z.uuid()).max(BULK_MAX).parse(requestIds)
  const results: BulkResult[] = []
  for (const id of ids) {
    try {
      await approveRequest(staffId, id)
      results.push({ id, ok: true })
    } catch (error) {
      results.push({ id, ok: false, error: error instanceof DomainError ? error.message : 'Something went wrong.' })
    }
  }
  return results
}

/** Revoking an organisation is the same as unpublishing it (ADM-6.8). */
export async function revokeOrganisation(organisationId: string, reason: string): Promise<void> {
  await unpublishOrganisation(organisationId, reasonSchema.parse(reason))
  bustOrganisation(organisationId)
}
