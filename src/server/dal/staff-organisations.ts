import 'server-only'

import type { Prisma } from '@/generated/prisma/client'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import type { OrganisationFilters } from '@/lib/validation/staff-filters'
import type { StaffOrganisationRow } from '@/lib/view-models/staff'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

function organisationWhere(filters: Omit<OrganisationFilters, 'page'>): Prisma.OrganisationWhereInput {
  const and: Prisma.OrganisationWhereInput[] = [{ deletedAt: null }]
  if (filters.q) and.push({ name: { contains: filters.q, mode: 'insensitive' } })
  if (filters.type) and.push({ type: filters.type })
  if (filters.status) and.push({ status: filters.status })
  if (filters.country) and.push({ country: filters.country })
  if (filters.subscription === 'NONE') and.push({ subscriptions: { none: { status: { not: 'ENDED' } } } })
  else if (filters.subscription) and.push({ subscriptions: { some: { status: filters.subscription } } })
  return { AND: and }
}

/** One database query: up to 35 organisations, which is five pages. */
async function organisationsWindow(
  filters: Omit<OrganisationFilters, 'page'>,
  windowIndex: number,
): Promise<QueryWindow<StaffOrganisationRow>> {
  'use cache'
  cacheStaffWindow()
  const where = organisationWhere(filters)
  const [rows, total] = await Promise.all([
    db.organisation.findMany({
      where,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select: {
        id: true,
        name: true,
        type: true,
        status: true,
        country: true,
        createdAt: true,
        subscriptions: {
          where: { status: { not: 'ENDED' } },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { status: true },
        },
      },
    }),
    db.organisation.count({ where }),
  ])
  return {
    rows: rows.map((o) => ({
      id: o.id,
      name: o.name,
      type: o.type,
      status: o.status,
      country: o.country,
      subscriptionStatus: o.subscriptions[0]?.status ?? null,
      createdAt: o.createdAt,
    })),
    total,
  }
}

export async function listStaffOrganisations(filters: OrganisationFilters): Promise<Paged<StaffOrganisationRow>> {
  const { page, ...rest } = filters
  return pageFrom(await organisationsWindow(rest, windowOf(page).index), page)
}

/** The extra facts on the staff page of an organisation: managers with their email, subscription, counts. */
export async function getStaffOrganisationFacts(organisationId: string) {
  const [members, subscription, offers, applications] = await Promise.all([
    db.organisationMember.findMany({
      where: { organisationId, status: { in: ['PENDING', 'ACTIVE'] } },
      orderBy: { createdAt: 'asc' },
      select: {
        userId: true,
        status: true,
        source: true,
        user: { select: { firstName: true, lastName: true, email: true, documentStatus: true } },
      },
    }),
    db.subscription.findFirst({
      where: { organisationId, status: { not: 'ENDED' } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, kind: true, status: true, currentPeriodEnd: true, plan: { select: { name: true } } },
    }),
    db.offer.count({ where: { organisationId } }),
    db.application.count({ where: { organisationId } }),
  ])
  return { members, subscription, offers, applications }
}

/** What staff may see of an offer: the public details only (ADM-9.1). */
export async function getStaffOffer(offerId: string) {
  return db.offer.findUnique({
    where: { id: offerId },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      paid: true,
      locationText: true,
      publishedAt: true,
      expiresAt: true,
      closedAt: true,
      closedReason: true,
      closedByStaffId: true,
      organisation: { select: { id: true, name: true, type: true, slug: true } },
      positions: { select: { position: { select: { label: true } } } },
      skills: { select: { skill: { select: { label: true } } } },
    },
  })
}
