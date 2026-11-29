import { MapPin } from 'lucide-react'
import Link from 'next/link'

import { Container } from '@/components/layout/container'
import { CoachCard } from '@/components/organisations/coach-card'
import { MapEmbed } from '@/components/shared/map-embed'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { ChipList, FactList, ProfileSection, StatTile } from '@/components/shared/profile-section'
import { LinkButton } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { formatDate } from '@/lib/format/date'
import type { OrganisationPageData } from '@/lib/view-models/organisations'

const dayLabels: Record<string, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
}

type Props = {
  org: OrganisationPageData
  countryNames: Record<string, string>
  /** Per-viewer pieces (message button, players, offers) are passed in as slots. */
  actions?: React.ReactNode
  offers?: React.ReactNode
  players?: React.ReactNode
}

/** The public organisation page: a header with the logo and key facts, then the details in blocks. */
export function OrganisationView({ org, countryNames, actions, offers, players }: Props): React.JSX.Element {
  const countryText = org.address.country ? countryNames[org.address.country] : null
  const place = [org.address.city, countryText].filter(Boolean).join(', ')
  const addressText = [
    org.address.line1,
    org.address.line2,
    org.address.city,
    org.address.region,
    org.address.postcode,
    countryText,
  ]
    .filter(Boolean)
    .join(', ')
  const stats: [string, React.ReactNode][] = [
    ['Founded', org.foundedYear?.toString()],
    ['Level', org.level],
    ['Industry', org.industry],
  ]
  const shownStats = stats.filter(([, v]) => Boolean(v))

  return (
    <>
      <header className="bg-surface py-3xl">
        <Container className="grid items-center gap-xl px-lg lg:grid-cols-4">
          <div className="bg-white border-thin border-border flex aspect-square items-center justify-center p-lg">
            <OrganisationLogo fileId={org.logoFileId} name={org.name} className="size-full" />
          </div>
          <div className="flex flex-col gap-md lg:col-span-3">
            <div className="flex flex-col gap-xs">
              <p className="text-eyebrow">{org.typeLabel}</p>
              <h1 className="text-title">{org.name}</h1>
            </div>
            {place ? (
              <p className="text-body flex items-center gap-xs">
                <Icon icon={MapPin} size="md" className="text-accent" />
                {place}
              </p>
            ) : null}
            {shownStats.length > 0 ? (
              <dl className="grid grid-cols-2 gap-xs md:grid-cols-3">
                {shownStats.map(([label, value]) => (
                  <StatTile key={label} label={label} value={value} />
                ))}
              </dl>
            ) : null}
            <div className="flex flex-wrap gap-sm">
              {actions}
              {org.website ? (
                <LinkButton href={org.website} rel="noopener noreferrer" target="_blank" variant="ghost">
                  Visit website
                </LinkButton>
              ) : null}
            </div>
          </div>
        </Container>
      </header>

      <Container className="grid items-start gap-lg px-lg py-3xl lg:grid-cols-3">
        <div className="flex flex-col gap-lg lg:col-span-2">
          {org.descriptionHtml ? (
            <ProfileSection title="About">
              {/* The only place stored HTML is rendered: it was cleaned by sanitize-html when it was saved. */}
              <div className="rich-text text-body" dangerouslySetInnerHTML={{ __html: org.descriptionHtml }} />
            </ProfileSection>
          ) : null}

          {org.coaches.length > 0 ? (
            <ProfileSection title="Coaches">
              <ul className="grid gap-md md:grid-cols-2 lg:grid-cols-3">
                {org.coaches.map((c) => (
                  <CoachCard key={c.id} coach={c} />
                ))}
              </ul>
            </ProfileSection>
          ) : null}

          {offers}
          {players}

          {org.seasons.length > 0 ? (
            <ProfileSection title="Seasons">
              <ul className="flex flex-col gap-xs">
                {org.seasons.map((s) => (
                  <li key={s.id} className="text-body flex flex-wrap items-baseline justify-between gap-xs">
                    <span className="text-label">{s.label}</span>
                    <span className="text-hint">
                      {formatDate(s.startDate)} to {formatDate(s.endDate)}
                    </span>
                  </li>
                ))}
              </ul>
            </ProfileSection>
          ) : null}

          {org.previousResults ? (
            <ProfileSection title="Previous results">
              <p className="text-body whitespace-pre-line">{org.previousResults}</p>
            </ProfileSection>
          ) : null}

          {org.pathways.length > 0 ? (
            <ProfileSection title="College and university pathways">
              <ul className="flex flex-col gap-xs">
                {org.pathways.map((p) => (
                  <li key={p.id} className="text-body">
                    {p.href ? (
                      <Link href={p.href} className="text-link">
                        {p.text}
                      </Link>
                    ) : (
                      p.text
                    )}
                  </li>
                ))}
              </ul>
            </ProfileSection>
          ) : null}
        </div>

        <aside className="flex flex-col gap-lg">
          <ProfileSection title="Details">
            <FactList
              items={[
                ['Email', org.officialEmail],
                ['Phone', org.officialPhone],
                [
                  'Website',
                  org.website ? (
                    <a href={org.website} className="text-link" rel="noopener noreferrer" target="_blank">
                      {org.website}
                    </a>
                  ) : null,
                ],
              ]}
            />
            <ChipList label="Leagues" items={org.leagues} />
          </ProfileSection>

          {org.placeId && org.mapAddress ? (
            <ProfileSection title="Location">
              <MapEmbed placeId={org.placeId} address={org.mapAddress} title={`Map of ${org.name}`} />
            </ProfileSection>
          ) : addressText ? (
            <ProfileSection title="Location">
              <p className="text-body">{addressText}</p>
            </ProfileSection>
          ) : null}

          {org.trainingGround || org.playingGround ? (
            <ProfileSection title="Grounds">
              {org.trainingGround ? (
                org.trainingGround.placeId ? (
                  <MapEmbed
                    placeId={org.trainingGround.placeId}
                    address={`Training: ${org.trainingGround.text}`}
                    title="Training ground map"
                  />
                ) : (
                  <p className="text-body">Training: {org.trainingGround.text}</p>
                )
              ) : null}
              {org.playingGround ? (
                org.playingGround.placeId ? (
                  <MapEmbed
                    placeId={org.playingGround.placeId}
                    address={`Playing: ${org.playingGround.text}`}
                    title="Playing ground map"
                  />
                ) : (
                  <p className="text-body">Playing: {org.playingGround.text}</p>
                )
              ) : null}
            </ProfileSection>
          ) : null}

          {org.trainingSessions.length > 0 ? (
            <ProfileSection title="Training days">
              <FactList
                items={org.trainingSessions.map((s) => [dayLabels[s.day] ?? s.day, `${s.startTime} to ${s.endTime}`])}
              />
            </ProfileSection>
          ) : null}

          {org.social.length > 0 ? (
            <ProfileSection title="Social">
              <ul className="flex flex-wrap gap-md">
                {org.social.map((s) => (
                  <li key={s.label}>
                    <a href={s.url} className="text-link" rel="noopener noreferrer" target="_blank">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </ProfileSection>
          ) : null}
        </aside>
      </Container>
    </>
  )
}
