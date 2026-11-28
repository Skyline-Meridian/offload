import 'server-only'

import { routes } from '@/lib/routes'
import type { Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { notify, staffUserIds } from '@/server/notify'

export type PendingKind = 'player' | 'manager' | 'claim' | 'organisation' | 'change'

const kinds: Record<PendingKind, { type: string; path: string; summary: string }> = {
  player: {
    type: 'verification.player-pending',
    path: routes.staff.verifyUsers,
    summary: 'A player is waiting for review.',
  },
  manager: {
    type: 'verification.manager-pending',
    path: routes.staff.verifyUsers,
    summary: 'A manager is waiting for review.',
  },
  claim: {
    type: 'verification.claim-pending',
    path: routes.staff.verifyUsers,
    summary: 'A manager asked to claim an organisation.',
  },
  organisation: {
    type: 'verification.organisation-pending',
    path: routes.staff.verifyOrganisations,
    summary: 'An organisation is waiting for review.',
  },
  change: {
    type: 'organisation.change-requested',
    path: routes.staff.changes,
    summary: 'An organisation asked for a change.',
  },
}

/** A new item waits for review: every staff member gets an in-app notification and one email (ADM-4.10). */
export async function notifyStaffPending(tx: Tx, kind: PendingKind, subjectName?: string): Promise<void> {
  const info = kinds[kind]
  const ids = await staffUserIds(tx)
  if (ids.length === 0) return
  await notify(tx, { userIds: ids, type: info.type, linkPath: info.path, subjectName })
  const staff = await tx.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, email: true, firstName: true },
  })
  for (const member of staff) {
    await sendEmail(tx, {
      type: 'staff.pending',
      to: member.email,
      userId: member.id,
      variables: {
        firstName: member.firstName ?? 'there',
        summary: subjectName && kind !== 'player' ? `${info.summary} (${subjectName})` : info.summary,
        link: `${env.APP_URL}${info.path}`,
      },
    })
  }
}
