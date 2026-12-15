import type { Metadata } from 'next'

import { LoginRequired } from '@/components/gates'
import { DirectoryHeader } from '@/components/layout/directory-header'
import { OfferDirectory } from '@/components/offers/offer-directory'
import { OfferFilters } from '@/components/offers/offer-filters'
import { ActiveFilters } from '@/components/shared/active-filters'
import { DirectoryLayout } from '@/components/shared/directory-layout'
import { DirectoryTabs } from '@/components/shared/directory-tabs'
import { ListingMap } from '@/components/shared/listing-map'
import { EmptyState } from '@/components/ui/empty-state'
import { activeFilterChips, chipLabel, requestParams } from '@/lib/active-filters'
import { routes } from '@/lib/routes'
import { offerFiltersToParams, parseOfferFilters } from '@/lib/validation/offer'
import { getOfferReferenceData, listOfferMarkers, searchOffers } from '@/server/dal/offers'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Offers' }

const listKeys = ['positions', 'skills', 'organisationTypes']

/** Who offers, as the tabs of the WordPress offers page. */
const tabs = [
  { key: 'ALL', label: 'All offers' },
  { key: 'CLUB', label: 'Club offers' },
  { key: 'UNION', label: 'Union offers' },
  { key: 'INSTITUTION', label: 'College / University offers' },
  { key: 'BRAND', label: 'Brand offers' },
] as const

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) return <LoginRequired next={routes.offers} />
  const query = await searchParams
  const filters = parseOfferFilters(query)
  const isMapView = (Array.isArray(query.view) ? query.view[0] : query.view) === 'map'
  const [page, markerResult, reference] = await Promise.all([
    isMapView ? Promise.resolve(null) : searchOffers(filters),
    isMapView ? listOfferMarkers(filters) : Promise.resolve(null),
    getOfferReferenceData(),
  ])

  const positions = reference.positions.map((p) => ({ value: p.id, label: p.label }))
  const skills = reference.skills.map((s) => ({ value: s.id, label: s.label }))
  const names = (list: { value: string; label: string }[]) => new Map(list.map((o) => [o.value, o.label]))

  const current = requestParams(query, listKeys)
  const isMap = isMapView
  const chosenType = filters.organisationTypes.length === 1 ? filters.organisationTypes[0] : undefined
  // The type tabs open the list; the map tab keeps the chosen type and the other filters.
  const tabHref = (key: string): string => {
    const params = new URLSearchParams(current)
    params.delete('organisationTypes')
    params.delete('view')
    if (key === 'MAP') {
      if (chosenType) params.set('organisationTypes', chosenType)
      params.set('view', 'map')
    } else if (key !== 'ALL') params.set('organisationTypes', key)
    return params.size > 0 ? `${routes.offers}?${params.toString()}` : routes.offers
  }
  const keep: Record<string, string> = {}
  if (chosenType) keep.organisationTypes = chosenType
  if (filters.organisation) keep.organisation = filters.organisation
  if (isMap) keep.view = 'map'

  const chips = activeFilterChips(routes.offers, current, (name, value) => {
    switch (name) {
      case 'q':
        return chipLabel('Search', value)
      case 'paid':
        return value === 'PAID' ? 'Paid' : 'Unpaid'
      case 'from':
        return chipLabel('From', value)
      case 'to':
        return chipLabel('To', value)
      case 'positions':
        return chipLabel('Position', value, names(positions))
      case 'skills':
        return chipLabel('Skill', value, names(skills))
      case 'organisation':
        return 'One organisation'
      default:
        return null
    }
  })

  return (
    <main>
      <DirectoryHeader title="Offers" image="/images/directories/running.png" focus="top" />
      <DirectoryLayout filters={<OfferFilters filters={filters} positions={positions} skills={skills} keep={keep} />}>
        <DirectoryTabs
          label="Offered by"
          active={isMap ? 'MAP' : (chosenType ?? 'ALL')}
          tabs={[...tabs, { key: 'MAP', label: 'Map' }].map((t) => ({
            key: t.key,
            label: t.label,
            href: tabHref(t.key),
          }))}
        />
        {page ? (
          <>
            <ActiveFilters
              summary={`${page.total} ${page.total === 1 ? 'offer' : 'offers'}`}
              chips={chips}
              clearHref={routes.offers}
            />
            {page.offers.length === 0 ? (
              <EmptyState title="No offers found">Try changing your filters.</EmptyState>
            ) : (
              <OfferDirectory
                key={JSON.stringify(Object.fromEntries(offerFiltersToParams(filters)))}
                initial={page.offers}
                initialCursor={page.nextCursor}
                params={Object.fromEntries(offerFiltersToParams(filters))}
              />
            )}
          </>
        ) : markerResult ? (
          <>
            <ActiveFilters
              summary={`${markerResult.markers.length + markerResult.withoutLocation} offers`}
              chips={chips}
              clearHref={`${routes.offers}?view=map`}
            />
            <ListingMap markers={markerResult.markers} withoutLocation={markerResult.withoutLocation} noun="offers" />
          </>
        ) : null}
      </DirectoryLayout>
    </main>
  )
}
