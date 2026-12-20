import 'server-only'

import { createHash, randomBytes } from 'node:crypto'

import { HOUR } from '@/lib/constants'
import { DomainError } from '@/lib/errors'
import { formatCountdown, newsletterCooldownSeconds } from '@/lib/format/newsletter'
import { messages, newsletterTexts } from '@/lib/messages'
import { routes } from '@/lib/routes'
import { audit } from '@/server/audit'
import { verifyPassword } from '@/server/auth/passwords'
import { db, type Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { enqueue } from '@/server/outbox'
import { hit } from '@/server/rate-limit'
import { claimGuestForUser } from '@/server/services/newsletter/guests'
import { clearMemberConfirmation, sendMemberConfirmation } from '@/server/services/newsletter/members'

const CHANGE_EMAIL_PREFIX = 'change-email:'
const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')

/** Checks the password of a signed-in user, with a rate limit, for actions that need it (ADM-1.4). */
export async function assertOwnPassword(userId: string, password: string): Promise<void> {
  if (!(await hit('accountSensitiveUser', userId)).allowed)
    throw new DomainError('rate-limited', messages.tooManyRequests)
  const account = await db.account.findUnique({ where: { userId }, select: { password: true } })
  if (!account?.password || !(await verifyPassword({ hash: account.password, password }))) {
    throw new DomainError('bad-password', 'The password is incorrect.')
  }
}

async function sendChangeLink(tx: Tx, userId: string, firstName: string | null, newEmail: string): Promise<void> {
  await tx.verification.deleteMany({ where: { value: userId, identifier: { startsWith: CHANGE_EMAIL_PREFIX } } })
  const token = randomBytes(32).toString('base64url')
  await tx.verification.create({
    data: {
      identifier: `${CHANGE_EMAIL_PREFIX}${sha256(token)}`,
      value: userId,
      expiresAt: new Date(Date.now() + 48 * HOUR * 1000),
    },
  })
  await sendEmail(tx, {
    type: 'auth.change-email',
    to: newEmail,
    userId,
    variables: { firstName: firstName ?? 'there', link: `${env.APP_URL}${routes.confirmEmail}?token=${token}` },
  })
}

/** The new address waits in `pendingEmail`. The account email changes only when the link sent there is used (ADM-1.5). */
export async function requestEmailChange(userId: string, newEmail: string, password: string): Promise<void> {
  await assertOwnPassword(userId, password)
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true, firstName: true } })
    if (!user) throw new DomainError('not-found', 'Account not found.')
    if (user.email === newEmail) throw new DomainError('same-email', 'This is already your email address.')
    if (await tx.user.findUnique({ where: { email: newEmail }, select: { id: true } })) {
      throw new DomainError('email-taken', 'This email address cannot be used.')
    }
    await tx.user.update({ where: { id: userId }, data: { pendingEmail: newEmail } })
    await sendChangeLink(tx, userId, user.firstName, newEmail)
    await audit(tx, {
      action: 'account.email-change-requested',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
    })
  })
}

export async function resendEmailChange(userId: string): Promise<void> {
  if (!(await hit('verificationResendUser', userId)).allowed)
    throw new DomainError('rate-limited', messages.tooManyRequests)
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { pendingEmail: true, firstName: true } })
    if (!user?.pendingEmail) throw new DomainError('no-pending', 'There is no email change waiting.')
    await sendChangeLink(tx, userId, user.firstName, user.pendingEmail)
  })
}

export async function cancelEmailChange(userId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { pendingEmail: null } })
    await tx.verification.deleteMany({ where: { value: userId, identifier: { startsWith: CHANGE_EMAIL_PREFIX } } })
  })
}

/** Used by the confirmation page. The link is the proof; no sign-in is needed. */
export async function confirmEmailChange(token: string): Promise<'done' | 'invalid'> {
  const identifier = `${CHANGE_EMAIL_PREFIX}${sha256(token)}`
  return db.$transaction(async (tx) => {
    const row = await tx.verification.findFirst({ where: { identifier } })
    if (!row || row.expiresAt < new Date()) return 'invalid'
    const user = await tx.user.findUnique({
      where: { id: row.value },
      select: {
        id: true,
        email: true,
        pendingEmail: true,
        status: true,
        isNewsletterOptedIn: true,
        newsletterConfirmedAt: true,
      },
    })
    if (!user?.pendingEmail || user.status !== 'ACTIVE') return 'invalid'
    if (await tx.user.findUnique({ where: { email: user.pendingEmail }, select: { id: true } })) return 'invalid'
    await tx.user.update({
      where: { id: user.id },
      data: {
        email: user.pendingEmail,
        pendingEmail: null,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        isEmailUndeliverable: false,
        // Kit has the old address, so the stored tag does not describe the new one.
        newsletterTag: null,
      },
    })
    await tx.verification.deleteMany({ where: { value: user.id, identifier: { startsWith: CHANGE_EMAIL_PREFIX } } })
    // The new address may be one that signed up in the footer.
    const adopted = await claimGuestForUser(tx, user.id)
    if (user.isNewsletterOptedIn && user.newsletterConfirmedAt) {
      // The one way into Kit without a confirmation click: the link that changed the address proves the same person
      // owns it, so the new address gets the subscription the account already had, and the old address leaves the list.
      await enqueue(tx, 'newsletter.unsubscribe', { userId: user.id, email: user.email })
      await enqueue(tx, 'newsletter.subscribe', { userId: user.id })
    } else if (user.isNewsletterOptedIn && !adopted) {
      // Still waiting for the confirmation click: the earlier link went to the old address, so the new one gets its own.
      await sendMemberConfirmation(tx, user.id)
    }
    await audit(tx, {
      action: 'account.email-changed',
      subjectType: 'User',
      subjectId: user.id,
      relatedUserIds: [user.id],
    })
    return 'done'
  })
}

export type NewsletterChange = 'unsubscribed' | 'subscribed' | 'confirmation-sent' | 'unchanged'

/**
 * The newsletter box on the account page.
 * - Emptied: unsubscribed in Kit, and any confirmation link still out stops working.
 * - Ticked by someone who confirmed before: subscribed again at once, no email.
 * - Ticked by someone who never confirmed: our confirmation email goes out, and nobody is added to Kit until the click.
 */
export async function setNewsletter(userId: string, optedIn: boolean): Promise<NewsletterChange> {
  const current = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, isNewsletterOptedIn: true, newsletterConfirmedAt: true, newsletterChangedAt: true },
  })
  if (!current) throw new DomainError('not-found', 'Account not found.')
  if (current.isNewsletterOptedIn === optedIn) return 'unchanged'
  const now = new Date()
  const wait = newsletterCooldownSeconds(current.newsletterChangedAt, now)
  if (wait > 0) throw new DomainError('rate-limited', newsletterTexts.errors.changedRecently(formatCountdown(wait)))
  const needsEmail = optedIn && !current.newsletterConfirmedAt
  if (needsEmail && !(await hit('newsletterEmail', current.email)).allowed)
    throw new DomainError('rate-limited', newsletterTexts.errors.resendLimit)
  return db.$transaction(async (tx): Promise<NewsletterChange> => {
    let change: NewsletterChange
    if (!optedIn) {
      await tx.user.update({ where: { id: userId }, data: { isNewsletterOptedIn: false, newsletterChangedAt: now } })
      await clearMemberConfirmation(tx, userId)
      await enqueue(tx, 'newsletter.unsubscribe', { userId })
      change = 'unsubscribed'
    } else if (current.newsletterConfirmedAt) {
      await tx.user.update({
        where: { id: userId },
        data: { isNewsletterOptedIn: true, newsletterConsentAt: now, newsletterChangedAt: now },
      })
      await enqueue(tx, 'newsletter.subscribe', { userId })
      change = 'subscribed'
    } else {
      await tx.user.update({ where: { id: userId }, data: { isNewsletterOptedIn: true, newsletterChangedAt: now } })
      await sendMemberConfirmation(tx, userId)
      change = 'confirmation-sent'
    }
    await audit(tx, {
      action: 'account.newsletter',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { optedIn },
    })
    return change
  })
}

/**
 * Sends the newsletter confirmation email again to an account whose box is ticked but not confirmed yet (a link that
 * got lost or expired, or an account imported with the box ticked). The earlier link stops working. Limited per address.
 */
export async function resendNewsletterConfirmation(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, isNewsletterOptedIn: true, newsletterConfirmedAt: true },
  })
  if (!user?.isNewsletterOptedIn || user.newsletterConfirmedAt)
    throw new DomainError('not-waiting', newsletterTexts.errors.notWaiting)
  if (!(await hit('newsletterResendUser', userId)).allowed)
    throw new DomainError('rate-limited', newsletterTexts.errors.resendLimit)
  await db.$transaction((tx) => sendMemberConfirmation(tx, userId))
}

/**
 * "Cancel" next to the resend button: the account was waiting for its confirmation click and the person does not want
 * the newsletter after all. The box is emptied and the link stops working. Nothing was in Kit, so Kit is not called.
 * It works during the lock that follows ticking the box; it starts a new lock, so the box cannot be flipped at once.
 */
export async function cancelNewsletterConfirmation(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isNewsletterOptedIn: true, newsletterConfirmedAt: true },
  })
  if (!user?.isNewsletterOptedIn || user.newsletterConfirmedAt)
    throw new DomainError('not-waiting', newsletterTexts.errors.notWaiting)
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { isNewsletterOptedIn: false, newsletterChangedAt: new Date() },
    })
    await clearMemberConfirmation(tx, userId)
    await audit(tx, {
      action: 'account.newsletter',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { optedIn: false, via: 'cancel' },
    })
  })
}

export async function requestDataExport(userId: string): Promise<void> {
  if (!(await hit('dataExportUser', userId)).allowed) throw new DomainError('rate-limited', messages.tooManyRequests)
  await db.$transaction(async (tx) => {
    await enqueue(tx, 'export.user-data', { userId })
    await audit(tx, {
      action: 'account.export-requested',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
    })
  })
}

/** Records the current terms version for the signed-in user (ADM-13.2). */
export async function acceptTerms(userId: string, version: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { termsVersion: version, termsAcceptedAt: new Date() } })
    await audit(tx, {
      action: 'account.terms-accepted',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { version },
    })
  })
}
