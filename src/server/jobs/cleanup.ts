import 'server-only'

import { db } from '@/server/db'
import { purgeRateLimits } from '@/server/rate-limit'
import { storage } from '@/server/storage'

const DAY_MS = 86_400_000

/** Data export zips live 7 days; user list CSV files, which hold many email addresses, live 1 day. */
async function removeOldExports(now: Date): Promise<number> {
  const old = await db.file.findMany({
    where: {
      purpose: 'EXPORT',
      OR: [
        { mimeType: 'text/csv', createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
        { mimeType: { not: 'text/csv' }, createdAt: { lt: new Date(now.getTime() - 7 * DAY_MS) } },
      ],
    },
    select: { id: true, key: true },
  })
  for (const file of old) {
    await storage.remove('content', file.key).catch(() => undefined)
    await db.file.delete({ where: { id: file.id } }).catch(() => undefined)
  }
  return old.length
}

/** Removes expired sessions, verification tokens, old rate limit counters and uploads that were never finished. */
export async function cleanup(): Promise<Record<string, number>> {
  const now = new Date()
  const [sessions, verifications, tokens, rateLimits, files, sent] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.verification.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.token.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 7 * DAY_MS) } } }),
    purgeRateLimits(),
    db.file.updateMany({
      where: { status: 'PENDING', createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
      data: { status: 'REJECTED', rejectReason: 'Upload not completed' },
    }),
    db.outboxMessage.deleteMany({
      where: { status: 'SENT', createdAt: { lt: new Date(now.getTime() - 30 * DAY_MS) } },
    }),
  ])
  const exports = await removeOldExports(now)
  return {
    exports,
    sessions: sessions.count,
    verifications: verifications.count,
    tokens: tokens.count,
    rateLimits,
    abandonedUploads: files.count,
    sentOutbox: sent.count,
  }
}
