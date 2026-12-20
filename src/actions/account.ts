'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { DomainError } from '@/lib/errors'
import { type FormState } from '@/lib/form-state'
import { messages, newsletterTexts } from '@/lib/messages'
import { routes } from '@/lib/routes'
import {
  acceptInviteSchema,
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  ownProfileSchema,
} from '@/lib/validation/staff'
import { auth } from '@/server/auth'
import { getViewer } from '@/server/dal/viewer'
import { errorInfo, log } from '@/server/log'
import { withCaptcha } from '@/server/request'
import { parseForm, runUser } from '@/server/staff-action'
import { updateOwnProfile } from '@/server/services/accounts/profile'
import { acceptInvite } from '@/server/services/accounts/staff'
import { deleteAccount } from '@/server/services/accounts/delete'
import {
  acceptTerms,
  assertOwnPassword,
  cancelEmailChange,
  confirmEmailChange,
  requestDataExport,
  requestEmailChange,
  resendEmailChange,
  cancelNewsletterConfirmation,
  resendNewsletterConfirmation,
  setNewsletter,
  type NewsletterChange,
} from '@/server/services/accounts/self'
import { getSetting } from '@/server/settings'

/** A staff member saves their own name, phone and picture. Players and managers have their own profile forms. */
export async function saveOwnProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(ownProfileSchema, formData)
  if (!parsed.ok) return parsed.state
  return runUser(async (viewer) => {
    if (!viewer.isStaff) throw new DomainError('not-allowed', messages.notAllowed)
    await updateOwnProfile(viewer.user.id, parsed.data)
  })
}

export async function changeEmail(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(changeEmailSchema, formData)
  if (!parsed.ok) return parsed.state
  return runUser(
    (viewer) => requestEmailChange(viewer.user.id, parsed.data.email, parsed.data.password),
    'We have sent a link to the new address. Your email changes when you use it.',
  )
}

export async function resendChangeEmail(): Promise<FormState> {
  return runUser((viewer) => resendEmailChange(viewer.user.id), 'We have sent the link again.')
}

export async function cancelChangeEmail(): Promise<FormState> {
  return runUser((viewer) => cancelEmailChange(viewer.user.id), 'The email change was cancelled.')
}

/** The link in the email lands on a page with a button, so a mail scanner opening the link cannot confirm the change. */
export async function confirmEmailChangeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = z.string().min(20).max(200).safeParse(formData.get('token'))
  if (!token.success) return { status: 'error', message: 'This link is not valid.' }
  const result = await confirmEmailChange(token.data)
  if (result === 'invalid')
    return {
      status: 'error',
      message: 'This link is invalid or has expired. Start the change again from your profile.',
    }
  return { status: 'ok', message: 'Your email address has been changed.' }
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(changePasswordSchema, formData)
  if (!parsed.ok) return parsed.state
  return runUser(async (viewer) => {
    // The same limit as the other password checks in the dashboard.
    await assertOwnPassword(viewer.user.id, parsed.data.currentPassword)
    try {
      await auth.api.changePassword({
        body: {
          currentPassword: parsed.data.currentPassword,
          newPassword: parsed.data.password,
          revokeOtherSessions: true,
        },
        headers: await headers(),
      })
    } catch (error) {
      log.warn('password change failed', errorInfo(error))
      throw new DomainError('password-change', 'The password could not be changed. Check the rules and try again.')
    }
  }, 'Your password was changed. Other devices were signed out.')
}

export async function signOutEverywhere(): Promise<void> {
  const viewer = await getViewer()
  if (!viewer) redirect(routes.login)
  await auth.api.revokeSessions({ headers: await headers() })
  redirect(routes.login)
}

export async function setNewsletterAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const optedIn = formData.get('isNewsletterOptedIn') === 'on'
  let change: NewsletterChange = 'unchanged'
  let email = ''
  const state = await runUser(async (viewer) => {
    email = viewer.user.email
    change = await setNewsletter(viewer.user.id, optedIn)
  })
  if (state.status !== 'ok') return state
  const after = newsletterTexts.after
  const messageFor: Record<NewsletterChange, string> = {
    subscribed: after.subscribedAgain(email),
    unsubscribed: after.unsubscribed,
    'confirmation-sent': after.confirmationSent,
    unchanged: messages.saved,
  }
  return { status: 'ok', message: messageFor[change] }
}

export async function resendNewsletterConfirmationAction(): Promise<FormState> {
  let email = ''
  const state = await runUser(async (viewer) => {
    email = viewer.user.email
    await resendNewsletterConfirmation(viewer.user.id)
  })
  return state.status === 'ok' ? { status: 'ok', message: newsletterTexts.after.resent(email) } : state
}

export async function cancelNewsletterConfirmationAction(): Promise<FormState> {
  return runUser((viewer) => cancelNewsletterConfirmation(viewer.user.id), newsletterTexts.after.cancelled)
}

export async function requestExport(): Promise<FormState> {
  return runUser((viewer) => requestDataExport(viewer.user.id), "We'll email you a link within an hour.")
}

export async function deleteMyAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(deleteAccountSchema, formData)
  if (!parsed.ok) return parsed.state
  const result = await runUser(async (viewer) => {
    await assertOwnPassword(viewer.user.id, parsed.data.password)
    await deleteAccount(viewer.user.id)
  }, 'Your account was deleted.')
  if (result.status === 'ok') redirect(`${routes.home}?deleted=1`)
  return result
}

/** A new staff member sets a password from the invitation link, then is signed in (ADM-4.2). */
export async function acceptStaffInvite(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(acceptInviteSchema, formData)
  if (!parsed.ok) return parsed.state
  let email: string
  try {
    email = await acceptInvite(parsed.data.token, parsed.data.password)
  } catch (error) {
    if (error instanceof DomainError) return { status: 'error', message: error.message }
    log.error('accepting an invitation failed', errorInfo(error))
    return { status: 'error', message: messages.genericError }
  }
  try {
    await auth.api.signInEmail({
      body: { email, password: parsed.data.password },
      headers: withCaptcha(await headers(), String(formData.get('captchaToken') ?? '')),
    })
  } catch (error) {
    log.warn('sign-in after accepting an invitation failed', errorInfo(error))
    redirect(`${routes.login}?invited=1`)
  }
  redirect(routes.dashboard)
}

/** Records that the user accepted the current terms (ADM-13.2). */
export async function acceptCurrentTerms(): Promise<FormState> {
  const version = await getSetting<string>('terms.version')
  if (!version) return { status: 'error', message: messages.genericError }
  const result = await runUser((viewer) => acceptTerms(viewer.user.id, version), 'Thank you.')
  if (result.status === 'ok') redirect(routes.dashboard)
  return result
}
