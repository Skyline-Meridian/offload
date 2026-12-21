import 'server-only'

import { routes } from '@/lib/routes'
import { getPendingCounts, organisationTabs, userTabs } from '@/server/dal/staff-verification'
import { db } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { SUMMARY_RECIPIENTS_KEY } from '@/server/services/admin/settings'
import { getSetting } from '@/server/settings'

const DAY_MS = 86_400_000

/** 08:00: one email to each staff member with what is still waiting, only when something is (ADM-4.10). */
export async function staffSummary(): Promise<Record<string, number>> {
  const counts = await getPendingCounts()
  if (counts.total === 0) return { sent: 0, waiting: 0 }

  const lines: string[] = []
  for (const [tab, count] of Object.entries(counts.users))
    if (count > 0) lines.push(`${userTabs[tab as keyof typeof userTabs].label}: ${count}`)
  for (const [tab, count] of Object.entries(counts.organisations))
    if (count > 0) lines.push(`${organisationTabs[tab as keyof typeof organisationTabs].label}: ${count}`)
  if (counts.changes > 0) lines.push(`Organisation changes: ${counts.changes}`)
  if (counts.oldestAt)
    lines.push(`Oldest waiting: ${Math.max(0, Math.floor((Date.now() - counts.oldestAt.getTime()) / DAY_MS))} days`)

  // Administrators choose who gets it in the site settings. Until they have saved a choice, every active staff member does.
  const chosen = await getSetting<string[]>(SUMMARY_RECIPIENTS_KEY)
  const staff = await db.user.findMany({
    where: {
      role: { in: ['ADMINISTRATOR', 'OFFLOAD_ADMIN'] },
      status: 'ACTIVE',
      ...(Array.isArray(chosen) ? { id: { in: chosen } } : {}),
    },
    select: { id: true, email: true, firstName: true },
  })
  for (const member of staff) {
    await db.$transaction((tx) =>
      sendEmail(tx, {
        type: 'staff.summary',
        to: member.email,
        userId: member.id,
        variables: {
          firstName: member.firstName ?? 'there',
          summary: lines.join('\n'),
          link: `${env.APP_URL}${routes.staff.verifyUsers}`,
        },
      }),
    )
  }
  return { sent: staff.length, waiting: counts.total }
}
