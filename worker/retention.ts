import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '@/generated/prisma/client'
import { env } from '@/server/env'
import { errorInfo, log } from '@/server/log'

const DAY_MS = 86_400_000
const GENERAL_DAYS = 365 * 2
const BILLING_DAYS = 365 * 6
const BATCH = 1000

/**
 * Deletes audit events older than 2 years, and billing and subscription events older than 6 years (ADM-12.5),
 * in batches, with the one database role that is allowed to delete.
 */
export async function runAuditRetention(): Promise<void> {
  if (!env.DATABASE_URL_RETENTION) {
    log.warn('audit retention skipped, DATABASE_URL_RETENTION is not set')
    return
  }
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL_RETENTION }) })
  const isBilling = { OR: [{ action: { startsWith: 'billing.' } }, { action: { startsWith: 'subscription.' } }] }
  try {
    let deleted = 0
    for (const [days, billing] of [
      [GENERAL_DAYS, false],
      [BILLING_DAYS, true],
    ] as const) {
      const before = new Date(Date.now() - days * DAY_MS)
      for (;;) {
        const rows = await client.auditEvent.findMany({
          where: { createdAt: { lt: before }, ...(billing ? isBilling : { NOT: isBilling }) },
          select: { id: true },
          take: BATCH,
        })
        if (rows.length === 0) break
        const result = await client.auditEvent.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } })
        deleted += result.count
        if (rows.length < BATCH) break
      }
    }
    log.info('audit retention finished', { deleted })
  } catch (error) {
    log.error('audit retention failed', errorInfo(error))
  } finally {
    await client.$disconnect()
  }
}
