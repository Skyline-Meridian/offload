import 'server-only'

import { createHash, randomBytes } from 'node:crypto'

import { DAY, NEWSLETTER_CONFIRM_DAYS } from '@/lib/constants'
import { routes } from '@/lib/routes'
import { audit } from '@/server/audit'
import { db, type Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { enqueue } from '@/server/outbox'

/**
 * The newsletter choice of an account holder. The box on the account (`isNewsletterOptedIn`) says what they asked for.
 * Nobody is added to Kit until they click the link in our confirmation email, so:
 * - box ticked, `newsletterConfirmedAt` empty: waiting for the confirmation click
 * - box ticked, `newsletterConfirmedAt` set: subscribed
 * - box empty: not subscribed (after an unsubscribe `newsletterConfirmedAt` stays, so ticking the box again needs no new email)
 */

const TOKEN_PREFIX = 'newsletter-confirm:'
const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')

/** Queues the confirmation email for an account. An earlier link stops working. The caller applies any rate limit. */
export async function sendMemberConfirmation(tx: Tx, userId: string): Promise<void> {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } })
  if (!user) return
  await clearMemberConfirmation(tx, userId)
  const token = randomBytes(32).toString('base64url')
  await tx.verification.create({
    data: {
      identifier: `${TOKEN_PREFIX}${sha256(token)}`,
      value: userId,
      expiresAt: new Date(Date.now() + NEWSLETTER_CONFIRM_DAYS * DAY * 1000),
    },
  })
  await sendEmail(tx, {
    type: 'newsletter.confirm',
    to: user.email,
    userId,
    variables: { link: `${env.APP_URL}${routes.newsletterConfirm}?token=${token}` },
  })
}

/** Cancels the links of earlier confirmation emails (the box was emptied, or the address changed). */
export async function clearMemberConfirmation(tx: Tx, userId: string): Promise<void> {
  await tx.verification.deleteMany({ where: { value: userId, identifier: { startsWith: TOKEN_PREFIX } } })
}

/** The account a confirmation link belongs to, or null when the link is unknown or has expired. */
export async function findMemberForLink(token: string): Promise<string | null> {
  const row = await db.verification.findFirst({ where: { identifier: `${TOKEN_PREFIX}${sha256(token)}` } })
  return row && row.expiresAt >= new Date() ? row.value : null
}

/**
 * The account holder consented: the box is ticked, the confirmation is recorded and the worker adds the person to Kit.
 * `at` is when the consent was given, which is earlier than now for a guest whose subscription the account takes over.
 */
export async function confirmMember(
  tx: Tx,
  userId: string,
  options: { via: 'email' | 'footer'; at?: Date },
): Promise<void> {
  const at = options.at ?? new Date()
  const user = await tx.user.findUnique({ where: { id: userId }, select: { newsletterConfirmedAt: true } })
  if (!user) return
  await tx.user.update({
    where: { id: userId },
    data: {
      isNewsletterOptedIn: true,
      newsletterConfirmedAt: user.newsletterConfirmedAt ?? at,
      newsletterConsentAt: at,
    },
  })
  await clearMemberConfirmation(tx, userId)
  await enqueue(tx, 'newsletter.subscribe', { userId })
  await audit(tx, {
    action: 'account.newsletter',
    subjectType: 'User',
    subjectId: userId,
    relatedUserIds: [userId],
    data: { optedIn: true, via: options.via },
  })
}
