import 'server-only'

import { z } from 'zod'

import { NEWSLETTER_CHANGE_COOLDOWN } from '@/lib/constants'
import { audit } from '@/server/audit'
import { db } from '@/server/db'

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
 * When an account holder consents again, Kit may still send the "unsubscribed" event of their earlier unsubscribe a
 * little later. An event this soon after a consent is that echo, so it is ignored; the daily sync settles any real
 * unsubscribe it meets.
 */
const ECHO_WINDOW_MS = NEWSLETTER_CHANGE_COOLDOWN * 1000

/**
 * A person unsubscribed in Kit (the link in the footer of an email), so the newsletter choice on their account is
 * switched off, or the guest is marked unsubscribed. An account keeps its first confirmation, so ticking the box again
 * later needs no new email. A guest has to sign up in the footer again.
 */
export async function handleKitUnsubscribe(payload: unknown): Promise<number> {
  const emails = kitEmails(payload)
  if (emails.length === 0) return 0
  const echoCutoff = new Date(Date.now() - ECHO_WINDOW_MS)
  const [users, guests] = await Promise.all([
    db.user.updateMany({
      where: {
        email: { in: emails },
        isNewsletterOptedIn: true,
        OR: [{ newsletterConsentAt: null }, { newsletterConsentAt: { lt: echoCutoff } }],
      },
      data: { isNewsletterOptedIn: false, newsletterTag: null },
    }),
    db.newsletterGuest.updateMany({
      where: { email: { in: emails }, status: 'SUBSCRIBED' },
      data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date(), kitTag: null, confirmTokenHash: null },
    }),
  ])
  return users.count + guests.count
}
