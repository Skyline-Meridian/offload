import 'server-only'

import { DomainError } from '@/lib/errors'
import { reasonSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { db } from '@/server/db'
import { notifyRealtime } from '@/server/realtime-notify'
import { assertUserCanLeave } from '@/server/services/accounts/guards'
import { withdrawOpenApplicationsFor } from '@/server/services/applications'
import { listPlayer, unlistPlayer } from '@/server/services/players/listing'

/** Staff suspend an account (ADM-7.3). Sessions end, players leave the directory and open applications are withdrawn. */
export async function suspendUser(userId: string, reason: string): Promise<void> {
  const text = reasonSchema.parse(reason)
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, role: true, status: true } })
    if (!user || user.status === 'DELETED') throw new DomainError('not-found', 'This user was not found.')
    if (user.status === 'SUSPENDED') throw new DomainError('bad-state', 'This account is already suspended.')
    await assertUserCanLeave(tx, userId)
    await tx.user.update({ where: { id: userId }, data: { status: 'SUSPENDED' } })
    await tx.session.deleteMany({ where: { userId } })
    if (user.role === 'PLAYER') {
      await unlistPlayer(tx, userId)
      await withdrawOpenApplicationsFor(tx, userId)
    }
    await notifyRealtime(tx, { type: 'session.revoked', userId })
    await audit(tx, {
      action: 'user.suspended',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { reason: text },
    })
  })
}

export async function reactivateUser(userId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true, documentStatus: true },
    })
    if (!user || user.status !== 'SUSPENDED') throw new DomainError('bad-state', 'This account is not suspended.')
    await tx.user.update({ where: { id: userId }, data: { status: 'ACTIVE' } })
    if (user.role === 'PLAYER' && user.documentStatus === 'VERIFIED') await listPlayer(tx, userId)
    await audit(tx, { action: 'user.reactivated', subjectType: 'User', subjectId: userId, relatedUserIds: [userId] })
  })
}
