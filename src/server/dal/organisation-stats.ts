import 'server-only'

import type { Prisma } from '@/generated/prisma/client'
import type { OrgTypeKey } from '@/lib/constants'
import { routes } from '@/lib/routes'
import { db } from '@/server/db'

export type OrganisationStat = { label: string; value: number; href?: string }

export type OrganisationStats = {
  /** The players of the organisation. For a brand, the players who accepted it. */
  players: OrganisationStat[]
  offers: OrganisationStat[]
  applications: OrganisationStat[]
}

/** The players that are on the organisation's public page: listed, not hidden and with an active account. */
function playersWhere(organisationId: string, type: OrgTypeKey): Prisma.PlayerProfileWhereInput {
  const link: Prisma.PlayerProfileWhereInput =
    type === 'CLUB'
      ? { currentClubId: organisationId }
      : type === 'UNION'
        ? { currentUnionId: organisationId }
        : type === 'INSTITUTION'
          ? { currentInstitutionId: organisationId }
          : { brandLinks: { some: { organisationId, status: 'ACCEPTED' } } }
  return { ...link, listedAt: { not: null }, isHidden: false, user: { status: 'ACTIVE' } }
}

/** The figures of the manager's dashboard: players, offers and applications of one organisation. */
export async function getOrganisationStats(organisationId: string, type: OrgTypeKey): Promise<OrganisationStats> {
  const today = new Date()
  const endingBefore = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 6, today.getUTCDate()))
  const [players, endingSoon, pendingBrandLinks, offers, applications] = await Promise.all([
    db.playerProfile.count({ where: playersWhere(organisationId, type) }),
    type === 'BRAND'
      ? Promise.resolve(0)
      : db.playerProfile.count({
          where: { ...playersWhere(organisationId, type), contractEndDate: { gte: today, lte: endingBefore } },
        }),
    type === 'BRAND' ? db.playerBrand.count({ where: { organisationId, status: 'PENDING' } }) : Promise.resolve(0),
    db.offer.groupBy({ by: ['status'], where: { organisationId }, _count: { _all: true } }),
    db.application.groupBy({ by: ['status'], where: { organisationId }, _count: { _all: true } }),
  ])

  const offerCount = (status: string): number => offers.find((o) => o.status === status)?._count._all ?? 0
  const applicationCount = (status: string): number => applications.find((a) => a.status === status)?._count._all ?? 0
  const posted = offers.filter((o) => o.status !== 'DRAFT').reduce((sum, o) => sum + o._count._all, 0)
  const received = applications.reduce((sum, a) => sum + a._count._all, 0)

  return {
    players:
      type === 'BRAND'
        ? [
            { label: 'Players', value: players, href: routes.brandPlayers },
            { label: 'Requests waiting for the player', value: pendingBrandLinks, href: routes.brandPlayers },
          ]
        : [
            { label: 'Players', value: players },
            { label: 'Contracts ending in six months', value: endingSoon },
          ],
    offers: [
      { label: 'Offers posted', value: posted, href: routes.myOffers },
      { label: 'Open offers', value: offerCount('PUBLISHED'), href: routes.myOffers },
      { label: 'Closed or expired', value: offerCount('CLOSED') + offerCount('EXPIRED'), href: routes.myOffers },
      { label: 'Drafts', value: offerCount('DRAFT') + offerCount('PENDING'), href: routes.myOffers },
    ],
    applications: [
      { label: 'Applications received', value: received, href: routes.applications },
      { label: 'New', value: applicationCount('SUBMITTED'), href: routes.applications },
      { label: 'Shortlisted', value: applicationCount('SHORTLISTED'), href: routes.applications },
      { label: 'Contacted', value: applicationCount('CONTACTED'), href: routes.applications },
    ],
  }
}
