import 'server-only'

import { z } from 'zod'

import { audit } from '@/server/audit'
import { db } from '@/server/db'
import { enqueue } from '@/server/outbox'

const smtp2goEvent = z.object({
  event: z.string(),
  rcpt: z.string().optional(),
  bounce: z.string().optional(),
})

/**
 * SMTP2GO told us what happened to one email. A hard bounce or a spam complaint marks the address as
 * undeliverable, so the worker stops sending to it (design 01 section 9). Other events are ignored.
 */
export async function handleSmtp2goEvent(payload: unknown): Promise<'handled' | 'ignored'> {
  const parsed = smtp2goEvent.safeParse(payload)
  if (!parsed.success || !parsed.data.rcpt) return 'ignored'
  const { event, rcpt, bounce } = parsed.data
  const undeliverable = event === 'spam' || (event === 'bounce' && bounce === 'hard')
  if (!undeliverable) return 'ignored'
  const email = rcpt.trim().toLowerCase()
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email }, select: { id: true, isEmailUndeliverable: true } })
    if (!user || user.isEmailUndeliverable) return
    await tx.user.update({ where: { id: user.id }, data: { isEmailUndeliverable: true } })
    await audit(tx, {
      action: 'email.undeliverable',
      subjectType: 'User',
      subjectId: user.id,
      relatedUserIds: [user.id],
      data: { event },
    })
  })
  return 'handled'
}

/** Finds the subscriber's address in the different shapes Kit uses for its webhook bodies. */
function kitEmails(payload: unknown): string[] {
  const found: string[] = []
  const visit = (value: unknown, depth: number): void => {
    if (depth > 4 || value === null || typeof value !== 'object') return
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1)
      return
    }
    for (const [key, v] of Object.entries(value)) {
      if (key === 'email_address' && typeof v === 'string') found.push(v.trim().toLowerCase())
      else visit(v, depth + 1)
    }
  }
  visit(payload, 0)
  return [...new Set(found)]
}

/**
 * Kit says a person is active (they confirmed a subscription in Kit, for example after asking to come back). An
 * account or a guest with this address becomes subscribed, and the worker gives them their Kit tag. Addresses we do
 * not know (people who signed up only in Kit) are ignored.
 */
export async function handleKitActivate(payload: unknown): Promise<number> {
  const emails = kitEmails(payload)
  let handled = 0
  for (const email of emails) {
    const done = await db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        select: { id: true, status: true, isNewsletterOptedIn: true, newsletterTag: true },
      })
      if (user && user.status !== 'DELETED') {
        if (user.isNewsletterOptedIn && user.newsletterTag) return true
        if (!user.isNewsletterOptedIn) {
          await tx.user.update({ where: { id: user.id }, data: { isNewsletterOptedIn: true } })
          await audit(tx, {
            action: 'account.newsletter',
            subjectType: 'User',
            subjectId: user.id,
            relatedUserIds: [user.id],
            data: { optedIn: true, via: 'kit' },
          })
        }
        await enqueue(tx, 'newsletter.subscribe', { userId: user.id })
        return true
      }
      const guest = await tx.newsletterGuest.findUnique({
        where: { email },
        select: { id: true, status: true, kitTag: true, deletedAt: true },
      })
      if (!guest) return false
      if (guest.status === 'SUBSCRIBED' && guest.kitTag && !guest.deletedAt) return true
      await tx.newsletterGuest.update({
        where: { id: guest.id },
        data: {
          // Someone staff removed who confirms in Kit again is a new sign-up.
          deletedAt: null,
          status: 'SUBSCRIBED',
          confirmedAt: new Date(),
          unsubscribedAt: null,
          confirmTokenHash: null,
          confirmTokenExpiresAt: null,
        },
      })
      await enqueue(tx, 'newsletter.subscribe', { guestId: guest.id })
      return true
    })
    if (done) handled += 1
  }
  return handled
}

/** A person unsubscribed in Kit, so the newsletter choice on their account is switched off. */
export async function handleKitUnsubscribe(payload: unknown): Promise<number> {
  const emails = kitEmails(payload)
  if (emails.length === 0) return 0
  const [users, guests] = await Promise.all([
    db.user.updateMany({
      where: { email: { in: emails }, isNewsletterOptedIn: true },
      data: { isNewsletterOptedIn: false, newsletterTag: null },
    }),
    db.newsletterGuest.updateMany({
      where: { email: { in: emails }, status: { not: 'UNSUBSCRIBED' } },
      data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date(), kitTag: null, confirmTokenHash: null },
    }),
  ])
  return users.count + guests.count
}
