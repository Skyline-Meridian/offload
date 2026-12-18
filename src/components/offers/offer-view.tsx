import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { MapEmbed } from '@/components/shared/map-embed'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { ProfileSection } from '@/components/shared/profile-section'
import { ORG_TYPE_LABELS } from '@/lib/constants'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import type { OfferPageData } from '@/lib/view-models/offers'

/** Short values (positions, skills) as small grey pills. */
function Pills({ items }: { items: readonly string[] }): React.JSX.Element {
  return (
    <ul className="flex flex-wrap gap-xs">
      {items.map((item) => (
        <li key={item} className="bg-surface text-chip px-sm py-2xs rounded-pill">
          {item}
        </li>
      ))}
    </ul>
  )
}

function OfferMap({ offer }: { offer: OfferPageData }): React.JSX.Element | null {
  if (!offer.locationText) return null
  if (offer.locationPlaceId) {
    return <MapEmbed placeId={offer.locationPlaceId} address={offer.locationText} title="Offer location" />
  }
  if (offer.locationLatitude !== null && offer.locationLongitude !== null) {
    return (
      <MapEmbed
        latitude={offer.locationLatitude}
        longitude={offer.locationLongitude}
        address={offer.locationText}
        title="Offer location"
      />
    )
  }
  return <p className="text-body">{offer.locationText}</p>
}

/** The public offer: organisation and map on the left, the offer and the apply slot on the right. */
export function OfferView({ offer, apply }: { offer: OfferPageData; apply: React.ReactNode }): React.JSX.Element {
  return (
    <article className="grid items-start gap-lg lg:grid-cols-3">
      <aside className="flex flex-col gap-lg lg:col-span-1">
        <section className="bg-white border-thin border-border flex flex-col items-center gap-sm p-lg text-center">
          <OrganisationLogo fileId={offer.organisationLogoFileId} name={offer.organisationName} variant="large" />
          <Link href={routes.orgPage(offer.offeredBy, offer.organisationSlug)} className="hover:underline">
            <span className="text-h4">{offer.organisationName}</span>
          </Link>
          <Badge>{ORG_TYPE_LABELS[offer.offeredBy]}</Badge>
        </section>
        {offer.locationText ? (
          <ProfileSection title="Location">
            <OfferMap offer={offer} />
          </ProfileSection>
        ) : null}
      </aside>
      <div className="flex flex-col gap-lg lg:col-span-2">
        <header className="flex flex-col gap-xs">
          <h1 className="text-h2">{offer.title}</h1>
          <div className="flex flex-wrap gap-2xs">
            {offer.paid ? (
              <Badge variant={offer.paid === 'PAID' ? 'success' : 'neutral'}>
                {offer.paid === 'PAID' ? 'Paid' : 'Unpaid'}
              </Badge>
            ) : null}
            {offer.status !== 'PUBLISHED' ? <Badge variant="warning">{offer.status.toLowerCase()}</Badge> : null}
          </div>
          {offer.expiresAt ? <p className="text-hint">Closes {formatDate(offer.expiresAt)}</p> : null}
        </header>
        <section className="flex flex-col gap-xs">
          <h2 className="text-h3">About the offer</h2>
          {/* Stored HTML was cleaned by sanitize-html when the offer was saved. */}
          <div className="rich-text text-body" dangerouslySetInnerHTML={{ __html: offer.descriptionHtml }} />
        </section>
        {offer.positions.length > 0 ? (
          <section className="flex flex-col gap-xs">
            <h2 className="text-h3">Positions</h2>
            <Pills items={offer.positions} />
          </section>
        ) : null}
        {offer.skills.length > 0 ? (
          <section className="flex flex-col gap-xs">
            <h2 className="text-h3">Required skills</h2>
            <Pills items={offer.skills} />
          </section>
        ) : null}
        {apply}
      </div>
    </article>
  )
}
