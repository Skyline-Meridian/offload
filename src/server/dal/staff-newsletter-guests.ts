import 'server-only'

import type { Prisma } from '@/generated/prisma/client'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import type { NewsletterGuestFilters } from '@/lib/validation/staff-filters'
import type { NewsletterGuestRow } from '@/lib/view-models/staff'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

type FilterInput = Omit<NewsletterGuestFilters, 'page'>

function guestWhere(filters: FilterInput): Prisma.NewsletterGuestWhereInput {
  const and: Prisma.NewsletterGuestWhereInput[] = []
  if (filters.q) {
    and.push({
      OR: [
        { email: { contains: filters.q, mode: 'insensitive' } },
        { firstName: { contains: filters.q, mode: 'insensitive' } },
        { lastName: { contains: filters.q, mode: 'insensitive' } },
      ],
    })
  }
  // People staff removed on request are hidden.
  and.push({ deletedAt: null })
  // People who have not clicked the link yet are not subscribers, so they only show when asked for.
  if (filters.status) and.push({ status: filters.status })
  else and.push({ status: { in: ['SUBSCRIBED', 'UNSUBSCRIBED'] } })
  return { AND: and }
}

/** One database query: up to 35 guests, which is five pages. */
async function guestsWindow(filters: FilterInput, windowIndex: number): Promise<QueryWindow<NewsletterGuestRow>> {
  'use cache'
  cacheStaffWindow()
  const where = guestWhere(filters)
  const [rows, total] = await Promise.all([
    db.newsletterGuest.findMany({
      where,
      orderBy: [{ confirmedAt: { sort: 'desc', nulls: 'last' } }, { requestedAt: 'desc' }, { id: 'desc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
        kitTag: true,
        confirmedAt: true,
        requestedAt: true,
      },
    }),
    db.newsletterGuest.count({ where }),
  ])
  return {
    rows: rows.map((g) => ({
      id: g.id,
      email: g.email,
      name: [g.firstName, g.lastName].filter(Boolean).join(' '),
      status: g.status,
      kitTag: g.kitTag,
      at: g.confirmedAt ?? g.requestedAt,
    })),
    total,
  }
}

export async function listNewsletterGuests(filters: NewsletterGuestFilters): Promise<Paged<NewsletterGuestRow>> {
  const { page, ...rest } = filters
  return pageFrom(await guestsWindow(rest, windowOf(page).index), page)
}
