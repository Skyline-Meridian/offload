import { LoginRequired } from '@/components/gates'
import { DirectoryHeader } from '@/components/layout/directory-header'
import { OrganisationDirectory } from '@/components/organisations/organisation-directory'
import { OrganisationFilters } from '@/components/organisations/organisation-filters'
import { ActiveFilters } from '@/components/shared/active-filters'
import { DirectoryLayout } from '@/components/shared/directory-layout'
import { DirectoryTabs } from '@/components/shared/directory-tabs'
import { ListingMap } from '@/components/shared/listing-map'
import { EmptyState } from '@/components/ui/empty-state'
import { activeFilterChips, chipLabel, requestParams } from '@/lib/active-filters'
import type { OrgTypeKey } from '@/lib/constants'
import { routes } from '@/lib/routes'
import { organisationFiltersToParams, parseOrganisationFilters } from '@/lib/validation/organisation'
import { getOrganisationReferenceData, listOrganisationMarkers, searchOrganisations } from '@/server/dal/organisations'
import { getViewer } from '@/server/dal/viewer'

const titles: Record<OrgTypeKey, string> = {
  CLUB: 'Clubs',
  UNION: 'Unions',
  INSTITUTION: 'Colleges and universities',
  BRAND: 'Brands',
}

/** The name of the list tab, as on the WordPress archives. */
const tabNames: Record<OrgTypeKey, string> = {
  CLUB: 'Clubs',
  UNION: 'Unions',
  INSTITUTION: 'College / Universities',
  BRAND: 'Brands',
}

/** The header photo of each directory, as on the WordPress archives. */
const photos: Record<OrgTypeKey, string> = {
  CLUB: '/images/directories/kicking.png',
  UNION: '/images/directories/unions.png',
  INSTITUTION: '/images/directories/kicking.png',
  BRAND: '/images/directories/kicking.png',
}

/** The directory of one organisation type. Shared by the four route files. */
export async function OrganisationDirectoryPage({
  type,
  searchParams,
}: {
  type: OrgTypeKey
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  const path = routes.orgDirectory(type)
  if (!viewer) return <LoginRequired next={path} />

  const query = await searchParams
  const filters = parseOrganisationFilters(query)
  const isMap = (Array.isArray(query.view) ? query.view[0] : query.view) === 'map'
  const reference = await getOrganisationReferenceData()
  const params = Object.fromEntries(organisationFiltersToParams(filters))

  const countries = reference.countries.map((c) => ({ value: c.code, label: c.name }))
  const leagues = reference.leagues.map((l) => ({ value: l.id, label: l.name }))
  const industries = reference.industries.map((i) => ({ value: i.id, label: i.label }))
  const names = (list: { value: string; label: string }[]) => new Map(list.map((o) => [o.value, o.label]))
  const current = requestParams(query, ['leagues'])
  const chips = activeFilterChips(path, current, (name, value) => {
    switch (name) {
      case 'q':
        return chipLabel('Search', value)
      case 'country':
        return chipLabel('Country', value.toUpperCase(), names(countries))
      case 'leagues':
        return chipLabel('League', value, names(leagues))
      case 'industry':
        return chipLabel('Industry', value, names(industries))
      case 'institutionKind':
        return chipLabel('Type', value === 'COLLEGE' ? 'College' : 'University')
      case 'hasOffer':
        return 'Has an active offer'
      default:
        return null
    }
  })

  const tabHref = (map: boolean): string => {
    const next = new URLSearchParams(current)
    next.delete('view')
    if (map) next.set('view', 'map')
    return next.size > 0 ? `${path}?${next.toString()}` : path
  }

  const body = await (async (): Promise<{ summary: string; content: React.JSX.Element }> => {
    if (isMap) {
      const found = await listOrganisationMarkers(type, filters)
      const total = found.markers.length + found.withoutLocation
      return {
        summary: `${total} ${total === 1 ? 'result' : 'results'}`,
        content: <ListingMap markers={found.markers} withoutLocation={found.withoutLocation} noun="organisations" />,
      }
    }
    const page = await searchOrganisations(type, filters)
    return {
      summary: `${page.total} ${page.total === 1 ? 'result' : 'results'}`,
      content:
        page.organisations.length === 0 ? (
          <EmptyState title="No results found">Try changing your filters.</EmptyState>
        ) : (
          <OrganisationDirectory
            key={JSON.stringify(params)}
            type={type}
            initial={page.organisations}
            initialCursor={page.nextCursor}
            params={params}
          />
        ),
    }
  })()

  return (
    <main>
      <DirectoryHeader title={titles[type]} image={photos[type]} />
      <DirectoryLayout
        filters={
          <OrganisationFilters
            type={type}
            action={path}
            keep={isMap ? { view: 'map' } : undefined}
            filters={filters}
            countries={countries}
            leagues={leagues}
            industries={industries}
          />
        }
      >
        <DirectoryTabs
          label="View"
          active={isMap ? 'map' : 'list'}
          tabs={[
            { key: 'list', label: tabNames[type], href: tabHref(false) },
            { key: 'map', label: 'Map', href: tabHref(true) },
          ]}
        />
        <ActiveFilters summary={body.summary} chips={chips} clearHref={isMap ? `${path}?view=map` : path} />
        {body.content}
      </DirectoryLayout>
    </main>
  )
}
