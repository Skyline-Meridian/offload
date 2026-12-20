import 'server-only'

import { z } from 'zod'

import type { Prisma } from '@/generated/prisma/client'
import type { Tx } from '@/server/db'

export const outboxPayloads = {
  'email.send': z.object({
    type: z.string().min(1),
    to: z.email(),
    variables: z.record(z.string(), z.string()),
    replyTo: z.email().optional(),
    /** Recipient user, when there is one, so the worker can skip undeliverable addresses. */
    userId: z.uuid().optional(),
    /** Used by the worker to skip emails that are no longer needed (for example a read message). */
    context: z.record(z.string(), z.string()).optional(),
  }),
  /** An account holder (`userId`) or someone who signed up in the footer and confirmed (`guestId`). */
  'newsletter.subscribe': z.union([z.object({ userId: z.uuid() }), z.object({ guestId: z.uuid() })]),
  /**
   * `email` is given when the user row no longer holds the address (a deleted account, an old address after an email
   * change) or when there is no user (a guest staff removed). Without `email`, the address of `userId` is used.
   */
  'newsletter.unsubscribe': z.union([
    z.object({ userId: z.uuid(), email: z.email().optional() }),
    z.object({ email: z.email() }),
  ]),
  'image.process': z.object({ fileId: z.uuid() }),
  'export.user-data': z.object({ userId: z.uuid() }),
  'export.users-csv': z.object({ requestedById: z.uuid(), filters: z.record(z.string(), z.string()) }),
} as const

export type OutboxType = keyof typeof outboxPayloads
export type OutboxPayload<T extends OutboxType> = z.infer<(typeof outboxPayloads)[T]>

/** Adds a message to the outbox in the caller's transaction. It is sent after the transaction commits. */
export async function enqueue<T extends OutboxType>(tx: Tx, type: T, payload: OutboxPayload<T>): Promise<void> {
  const parsed = outboxPayloads[type].parse(payload)
  await tx.outboxMessage.create({ data: { type, payload: parsed as Prisma.InputJsonValue } })
}
