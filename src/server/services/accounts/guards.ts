import 'server-only'

import { DomainError } from '@/lib/errors'
import type { Tx } from '@/server/db'
import { assertNotLastVerifiedManager } from '@/server/services/organisations/members'

/** Locks the Administrator rows and refuses when this user is the only active Administrator left (ADM-4.3). */
export async function assertNotLastAdministrator(tx: Tx, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "role" = 'ADMINISTRATOR' AND "status" = 'ACTIVE' FOR UPDATE`
  const target = await tx.user.findUnique({ where: { id: userId }, select: { role: true, status: true } })
  if (!target || target.role !== 'ADMINISTRATOR' || target.status !== 'ACTIVE') return
  const others = await tx.user.count({ where: { role: 'ADMINISTRATOR', status: 'ACTIVE', id: { not: userId } } })
  if (others === 0)
    throw new DomainError('LAST_ADMINISTRATOR', 'There must always be at least one active Administrator.')
}

/** The guards for anything that takes a person away: deletion, suspension. */
export async function assertUserCanLeave(tx: Tx, userId: string): Promise<void> {
  await assertNotLastAdministrator(tx, userId)
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { role: true, documentStatus: true, isEmailVerified: true },
  })
  if (user?.role !== 'MANAGER' || user.documentStatus !== 'VERIFIED') return
  const member = await tx.organisationMember.findFirst({
    where: { userId, status: 'ACTIVE' },
    select: { organisationId: true },
  })
  if (member) await assertNotLastVerifiedManager(tx, member.organisationId, userId)
}
