import 'server-only'

import { createHash, randomBytes } from 'node:crypto'

import { DAY, NEWSLETTER_CONFIRM_DAYS, NEWSLETTER_CONSENT_VERSION } from '@/lib/constants'
import { DomainError } from '@/lib/errors'
import { routes } from '@/lib/routes'
import { audit } from '@/server/audit'
import { db, type Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { enqueue } from '@/server/outbox'
import { hit } from '@/server/rate-limit'
import { confirmMember, findMemberForLink } from '@/server/services/newsletter/members'

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')

/**
 * Someone asked for the newsletter in the footer. They get an email with a link; nothing else happens until they
 * click it. The caller shows the same answer whatever this does, so the form never tells who is already on the list.
 */
export async function requestGuestSubscription(email: string): Promise<void> {
  // Over the limit: do nothing, and say nothing different. This keeps one address from being flooded with emails.
  if (!(await hit('newsletterEmail', email)).allowed) return
  const token = randomBytes(32).toString('base64url')
  const confirmTokenExpiresAt = new Date(Date.now() + NEWSLETTER_CONFIRM_DAYS * DAY * 1000)
  await db.$transaction(async (tx) => {
    // An account that is already subscribed has nothing to confirm.
    const account = await tx.user.findUnique({
      where: { email },
      select: { status: true, isNewsletterOptedIn: true, newsletterConfirmedAt: true },
    })
    if (account && account.status !== 'DELETED' && account.isNewsletterOptedIn && account.newsletterConfirmedAt) return
    const existing = await tx.newsletterGuest.findUnique({
      where: { email },
      select: { id: true, status: true, deletedAt: true },
    })
    // Already subscribed: nothing to confirm.
    if (existing?.status === 'SUBSCRIBED' && !existing.deletedAt) return
    if (existing?.deletedAt) {
      // Staff removed this person on request. Signing up again starts from the beginning.
      await tx.newsletterGuest.update({
        where: { id: existing.id },
        data: {
          status: 'PENDING',
          deletedAt: null,
          firstName: null,
          lastName: null,
          kitTag: null,
          confirmedAt: null,
          unsubscribedAt: null,
          requestedAt: new Date(),
          confirmTokenHash: sha256(token),
          confirmTokenExpiresAt,
          consentVersion: NEWSLETTER_CONSENT_VERSION,
        },
      })
    } else if (existing) {
      // An unsubscribed person stays unsubscribed until they confirm again.
      await tx.newsletterGuest.update({
        where: { id: existing.id },
        data: { confirmTokenHash: sha256(token), confirmTokenExpiresAt, consentVersion: NEWSLETTER_CONSENT_VERSION },
      })
    } else {
      await tx.newsletterGuest.create({
        data: {
          email,
          confirmTokenHash: sha256(token),
          confirmTokenExpiresAt,
          consentVersion: NEWSLETTER_CONSENT_VERSION,
        },
      })
    }
    await sendEmail(tx, {
      type: 'newsletter.confirm',
      to: email,
      variables: { link: `${env.APP_URL}${routes.newsletterConfirm}?token=${token}` },
    })
  })
}

/**
 * What the link in a confirmation email is for: 'guest' (someone who signed up in the footer, asked for their name on
 * the page), 'member' (an account holder, no name asked), or null when the link is unknown or has expired.
 * Used by the page the link opens; changes nothing.
 */
export async function describeConfirmLink(token: string): Promise<'guest' | 'member' | null> {
  const guest = await db.newsletterGuest.findUnique({
    where: { confirmTokenHash: sha256(token) },
    select: { confirmTokenExpiresAt: true, email: true },
  })
  if (guest?.confirmTokenExpiresAt && guest.confirmTokenExpiresAt >= new Date()) {
    // An address that has an account is confirmed as that account, which already has a name, so no name is asked.
    const account = await db.user.findUnique({ where: { email: guest.email }, select: { status: true } })
    return account && account.status !== 'DELETED' ? 'member' : 'guest'
  }
  return (await findMemberForLink(token)) ? 'member' : null
}

/**
 * The button on the page the confirmation link opens. A button, not the link itself, confirms, so a mail scanner that
 * opens the link cannot subscribe anyone. The optional names (guests only) go to Kit with the subscription.
 * Returns null when the link is unknown or has expired.
 */
export async function confirmNewsletterLink(input: {
  token: string
  firstName?: string | undefined
  lastName?: string | undefined
}): Promise<'guest' | 'member' | null> {
  const now = new Date()
  return db.$transaction(async (tx) => {
    const memberId = await findMemberForLink(input.token)
    if (memberId) {
      await confirmMember(tx, memberId, { via: 'email' })
      return 'member'
    }
    const guest = await tx.newsletterGuest.findUnique({ where: { confirmTokenHash: sha256(input.token) } })
    if (!guest?.confirmTokenExpiresAt || guest.confirmTokenExpiresAt < now) return null

    const user = await tx.user.findUnique({
      where: { email: guest.email },
      select: { id: true, status: true },
    })
    if (user && user.status !== 'DELETED') {
      // The link proves the person controls this address, so the account takes over the subscription.
      await tx.newsletterGuest.delete({ where: { id: guest.id } })
      await confirmMember(tx, user.id, { via: 'footer' })
      return 'member'
    }

    await tx.newsletterGuest.update({
      where: { id: guest.id },
      data: {
        status: 'SUBSCRIBED',
        confirmedAt: now,
        unsubscribedAt: null,
        kitTag: null,
        firstName: input.firstName ?? null,
        lastName: input.lastName ?? null,
        // The link works once.
        confirmTokenHash: null,
        confirmTokenExpiresAt: null,
      },
    })
    await enqueue(tx, 'newsletter.subscribe', { guestId: guest.id })
    return 'guest'
  })
}

/**
 * Called when an account gets an address that is on the guest list: at registration, and when an email change is
 * confirmed. A guest who confirmed in the footer stays subscribed even if the registration box was left empty, because
 * they asked and confirmed: the account takes over, the guest row is removed and the worker swaps the Kit tag. A guest
 * who unsubscribed starts clean (the row is removed and the account decides). A guest who has not confirmed yet is left
 * alone: their link still works and then confirms the account. Returns true when a confirmed guest was taken over, so
 * the caller does not send a second confirmation email.
 */
export async function claimGuestForUser(tx: Tx, userId: string): Promise<boolean> {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } })
  if (!user) return false
  const guest = await tx.newsletterGuest.findUnique({
    where: { email: user.email },
    select: { id: true, status: true, deletedAt: true, confirmedAt: true },
  })
  // A guest staff removed on request is gone; the account starts from its own choice.
  if (!guest || guest.deletedAt || guest.status === 'PENDING') return false
  await tx.newsletterGuest.delete({ where: { id: guest.id } })
  if (guest.status === 'UNSUBSCRIBED') return false
  await confirmMember(tx, userId, { via: 'footer', at: guest.confirmedAt ?? new Date() })
  return true
}

/**
 * Staff remove a guest on request. The row is kept but hidden (soft delete) and the person is unsubscribed in Kit.
 * Signing up again later starts from the beginning.
 */
export async function removeGuest(guestId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const guest = await tx.newsletterGuest.findUnique({
      where: { id: guestId },
      select: { id: true, email: true, deletedAt: true },
    })
    if (!guest || guest.deletedAt) throw new DomainError('not-found', 'This person is no longer on the list.')
    await tx.newsletterGuest.update({
      where: { id: guest.id },
      data: {
        deletedAt: new Date(),
        status: 'UNSUBSCRIBED',
        unsubscribedAt: new Date(),
        kitTag: null,
        confirmTokenHash: null,
        confirmTokenExpiresAt: null,
      },
    })
    await enqueue(tx, 'newsletter.unsubscribe', { email: guest.email })
    await audit(tx, { action: 'newsletter.guest-removed', subjectType: 'NewsletterGuest', subjectId: guest.id })
  })
}
