import 'server-only'

import type { UserRole, UserStatus } from '@/generated/prisma/client'
import { db } from '@/server/db'

export type StaffAccountRow = {
  id: string
  name: string
  firstName: string
  lastName: string
  email: string
  role: UserRole
  status: UserStatus
  previousRole: UserRole | null
  /** True while the person has not yet accepted the invitation. */
  isInvited: boolean
}

export async function listStaffAccounts(): Promise<StaffAccountRow[]> {
  const rows = await db.user.findMany({
    where: { role: { in: ['ADMINISTRATOR', 'OFFLOAD_ADMIN'] }, status: { not: 'DELETED' } },
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      status: true,
      previousRole: true,
      account: { select: { id: true } },
    },
  })
  return rows.map((r) => ({
    id: r.id,
    name: [r.firstName, r.lastName].filter(Boolean).join(' ') || 'Unnamed',
    firstName: r.firstName ?? '',
    lastName: r.lastName ?? '',
    email: r.email,
    role: r.role,
    status: r.status,
    previousRole: r.previousRole,
    isInvited: r.account === null,
  }))
}
