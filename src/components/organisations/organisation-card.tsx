import Link from 'next/link'

import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { countryName } from '@/lib/countries'
import { routes } from '@/lib/routes'
import type { OrganisationCardData } from '@/lib/view-models/organisations'

/** A directory card as on the WordPress archives: the logo, large, with the name under it. */
export function OrganisationCard({ organisation }: { organisation: OrganisationCardData }): React.JSX.Element {
  const place = [organisation.city, countryName(organisation.country)].filter(Boolean).join(', ')
  return (
    <li className="bg-white border-thin border-border transition-fast hover:border-accent">
      <Link
        href={routes.orgPage(organisation.type, organisation.slug)}
        className="flex h-full flex-col items-center gap-sm p-md text-center hover:no-underline"
      >
        <OrganisationLogo
          fileId={organisation.logoFileId}
          name={organisation.name}
          variant="card"
          className="size-avatar-xl"
        />
        <span className="flex flex-col gap-2xs">
          <span className="text-h4">{organisation.name}</span>
          {place ? <span className="text-hint">{place}</span> : null}
        </span>
      </Link>
    </li>
  )
}
