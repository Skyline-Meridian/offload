import 'server-only'

import type { Prisma } from '@/generated/prisma/client'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import type { UserFilters } from '@/lib/validation/staff-filters'
import type { StaffUserRow } from '@/lib/view-models/staff'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

type FilterInput = Omit<UserFilters, 'page'>

/** The filter of the users list, also used by the CSV export so both show the same people. */
export function userWhere(filters: FilterInput): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = []
  if (filters.q) {
    and.push({
      OR: [
        { firstName: { contains: filters.q, mode: 'insensitive' } },
        { lastName: { contains: filters.q, mode: 'insensitive' } },
        { email: { contains: filters.q, mode: 'insensitive' } },
      ],
    })
  }
  if (filters.role) and.push({ role: filters.role })
  if (filters.status) and.push({ status: filters.status })
  else and.push({ status: { not: 'DELETED' } })
  if (filters.verification) and.push({ documentStatus: filters.verification })
  if (filters.organisationType)
    and.push({
      memberships: {
        some: { status: { in: ['PENDING', 'ACTIVE'] }, organisation: { type: filters.organisationType } },
      },
    })
  if (filters.country) and.push({ nationalities: { has: filters.country } })
  // "Joined" is the original WordPress signup date for imported users and the creation date for everyone else.
  if (filters.from) {
    const from = new Date(`${filters.from}T00:00:00.000Z`)
    and.push({ OR: [{ legacyRegisteredAt: { gte: from } }, { legacyRegisteredAt: null, createdAt: { gte: from } }] })
  }
  if (filters.to) {
    const before = new Date(new Date(`${filters.to}T00:00:00.000Z`).getTime() + 86_400_000)
    and.push({ OR: [{ legacyRegisteredAt: { lt: before } }, { legacyRegisteredAt: null, createdAt: { lt: before } }] })
  }
  return { AND: and }
}

const fullName = (u: { firstName: string | null; lastName: string | null }): string =>
  [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Unnamed'

/** One database query: up to 35 users, which is five pages. */
async function usersWindow(filters: FilterInput, windowIndex: number): Promise<QueryWindow<StaffUserRow>> {
  'use cache'
  cacheStaffWindow()
  const where = userWhere(filters)
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        documentStatus: true,
        createdAt: true,
        legacyRegisteredAt: true,
        isNewsletterOptedIn: true,
        newsletterConfirmedAt: true,
        newsletterTag: true,
        memberships: {
          where: { status: { in: ['PENDING', 'ACTIVE'] } },
          take: 1,
          select: { organisation: { select: { name: true, type: true } } },
        },
      },
    }),
    db.user.count({ where }),
  ])
  return {
    rows: rows.map((u) => ({
      id: u.id,
      name: fullName(u),
      email: u.email,
      role: u.role,
      status: u.status,
      documentStatus: u.documentStatus,
      organisationName: u.memberships[0]?.organisation.name ?? null,
      organisationType: u.memberships[0]?.organisation.type ?? null,
      joinedAt: u.legacyRegisteredAt ?? u.createdAt,
      isNewsletterOptedIn: u.isNewsletterOptedIn,
      newsletterConfirmedAt: u.newsletterConfirmedAt,
      newsletterTag: u.newsletterTag,
    })),
    total,
  }
}

export async function listStaffUsers(filters: UserFilters): Promise<Paged<StaffUserRow>> {
  const { page, ...rest } = filters
  return pageFrom(await usersWindow(rest, windowOf(page).index), page)
}

/** One user for the staff page. Message counts only, never message text (ADM-4.6). */
export async function getStaffUser(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      playerProfile: { select: { id: true, listedAt: true, _count: { select: { applications: true } } } },
      memberships: {
        orderBy: { createdAt: 'desc' },
        include: { organisation: { select: { id: true, name: true, type: true, status: true } } },
      },
      verifications: {
        orderBy: { submittedAt: 'desc' },
        take: 20,
        select: { id: true, subject: true, status: true, submittedAt: true, decidedAt: true, reason: true },
      },
      _count: { select: { messagesSent: true, parties: true } },
      account: { select: { id: true } },
    },
  })
  if (!user) return null
  return { ...user, name: fullName(user) }
}

export type StaffUser = NonNullable<Awaited<ReturnType<typeof getStaffUser>>>
