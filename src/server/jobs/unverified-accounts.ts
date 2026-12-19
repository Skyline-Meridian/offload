import 'server-only'

import { routes } from '@/lib/routes'
import { db } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { errorInfo, log } from '@/server/log'
import { deleteAccount } from '@/server/services/accounts/delete'

const DAY_MS = 86_400_000
const FIRST_REMINDER_DAYS = 150
const SECOND_REMINDER_DAYS = 173
const DELETE_DAYS = 180

/**
 * An account is unverified while both its email and its identity document are unverified (GEN-3.8).
 * Reminders go out after 150 and 173 days, and the account is deleted after 180 (GEN-3.9, GEN-3.10).
 * The age counts from the day the account was created on this site. Accounts imported from WordPress count from the
 * import date, so their 180 days start at go-live (their original signup date is kept in `legacyRegisteredAt`).
 */
export async function unverifiedAccounts(): Promise<Record<string, number>> {
  const now = Date.now()
  const candidates = await db.user.findMany({
    where: {
      role: { in: ['PLAYER', 'MANAGER'] },
      status: { not: 'DELETED' },
      isEmailVerified: false,
      documentStatus: { not: 'VERIFIED' },
      createdAt: { lt: new Date(now - FIRST_REMINDER_DAYS * DAY_MS) },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      createdAt: true,
      unverifiedReminderStage: true,
    },
  })
  let reminded = 0
  let deleted = 0
  for (const user of candidates) {
    const age = Math.floor((now - user.createdAt.getTime()) / DAY_MS)
    try {
      if (age >= DELETE_DAYS) {
        await deleteAccount(user.id)
        deleted += 1
        continue
      }
      const stage = age >= SECOND_REMINDER_DAYS ? 2 : age >= FIRST_REMINDER_DAYS ? 1 : 0
      if (stage <= user.unverifiedReminderStage) continue
      await db.$transaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { unverifiedReminderStage: stage } })
        await sendEmail(tx, {
          type: 'account.unverified-reminder',
          to: user.email,
          userId: user.id,
          variables: {
            firstName: user.firstName ?? 'there',
            daysLeft: String(DELETE_DAYS - age),
            link: `${env.APP_URL}${routes.verification}`,
          },
        })
      })
      reminded += 1
    } catch (error) {
      // One account that cannot be handled (for example the last manager of an organisation) must not stop the others.
      log.warn('unverified account skipped', { userId: user.id, ...errorInfo(error) })
    }
  }
  return { reminded, deleted }
}
