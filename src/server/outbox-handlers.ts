import 'server-only'

import { db } from '@/server/db'
import { deliverEmail } from '@/server/email/driver'
import { templateIdFor } from '@/server/email/send'
import { subscribeToNewsletter, unsubscribeFromNewsletter } from '@/server/integrations/newsletter'
import { log } from '@/server/log'
import { outboxPayloads, type OutboxPayload, type OutboxType } from '@/server/outbox'

type Handler<T extends OutboxType> = (payload: OutboxPayload<T>) => Promise<void>

/** Checks run just before an email is sent. Return false to skip it (for example a read message). */
type EmailGuard = (payload: OutboxPayload<'email.send'>) => Promise<boolean>
const emailGuards = new Map<string, EmailGuard>()

export function registerEmailGuard(emailType: string, guard: EmailGuard): void {
  emailGuards.set(emailType, guard)
}

const handlers: { [T in OutboxType]?: Handler<T> } = {
  'email.send': async (payload) => {
    if (payload.userId) {
      const user = await db.user.findUnique({ where: { id: payload.userId }, select: { isEmailUndeliverable: true } })
      if (user?.isEmailUndeliverable) {
        log.info('email skipped, address undeliverable', { emailType: payload.type })
        return
      }
    }
    const guard = emailGuards.get(payload.type)
    if (guard && !(await guard(payload))) return
    const templateId = templateIdFor(payload.type)
    if (!templateId) throw new Error(`Unknown email type ${payload.type}`)
    await deliverEmail({
      templateId,
      type: payload.type,
      to: payload.to,
      variables: payload.variables,
      replyTo: payload.replyTo,
    })
  },
  'newsletter.subscribe': async (payload) => {
    if ('guestId' in payload) {
      const guest = await db.newsletterGuest.findUnique({ where: { id: payload.guestId } })
      if (guest?.status !== 'SUBSCRIBED' || guest.deletedAt) return
      const result = await subscribeToNewsletter(guest, 'guest')
      if (result.tag) await db.newsletterGuest.update({ where: { id: guest.id }, data: { kitTag: result.tag } })
      return
    }
    const user = await db.user.findUnique({
      where: { id: payload.userId },
      select: { email: true, firstName: true, lastName: true, isNewsletterOptedIn: true, newsletterConfirmedAt: true },
    })
    // Nobody reaches Kit without our confirmation: a ticked box that nobody confirmed yet is not enough.
    if (!user?.isNewsletterOptedIn || !user.newsletterConfirmedAt) return
    const result = await subscribeToNewsletter(user, 'member')
    if (result.tag) await db.user.update({ where: { id: payload.userId }, data: { newsletterTag: result.tag } })
  },
  'newsletter.unsubscribe': async (payload) => {
    if (payload.email) return unsubscribeFromNewsletter(payload.email)
    if (!('userId' in payload)) return
    const user = await db.user.findUnique({
      where: { id: payload.userId },
      select: { email: true, isNewsletterOptedIn: true, newsletterConfirmedAt: true },
    })
    if (!user) return
    // The person ticked the box again before this job ran (for example after a retry): the newer choice stands.
    if (user.isNewsletterOptedIn && user.newsletterConfirmedAt) return
    await unsubscribeFromNewsletter(user.email)
    await db.user.update({ where: { id: payload.userId }, data: { newsletterTag: null } })
  },
}

/** Registers a handler from another module (files, exports), so this file does not import everything. */
export function registerHandler<T extends OutboxType>(type: T, handler: Handler<T>): void {
  ;(handlers as Record<string, Handler<OutboxType>>)[type] = handler as unknown as Handler<OutboxType>
}

export async function runHandler(type: string, payload: unknown): Promise<void> {
  if (!(type in outboxPayloads)) throw new Error(`Unknown outbox type ${type}`)
  const key = type as OutboxType
  const parsed = outboxPayloads[key].parse(payload)
  const handler = (handlers as Record<string, Handler<OutboxType>>)[key]
  if (!handler) throw new Error(`No handler for ${type}`)
  await handler(parsed as never)
}
