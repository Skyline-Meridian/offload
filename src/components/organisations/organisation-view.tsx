import {
  Briefcase,
  Building2,
  CalendarDays,
  Globe,
  Layers,
  Mail,
  MessagesSquare,
  Phone,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { TitleBar } from '@/components/content/section-title'
import { Container } from '@/components/layout/container'
import { CoachCard } from '@/components/organisations/coach-card'
import { MapEmbed } from '@/components/shared/map-embed'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { SocialLinks } from '@/components/shared/social-links'
import { FactList, ProfileSection } from '@/components/shared/profile-section'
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

/** One line of the facts in the header: a blue icon (or none) and the text, with a line under it. */
function HeroFact({ icon, children }: { icon?: LucideIcon; children: React.ReactNode }): React.JSX.Element {
  return (
    <li className="border-border text-body flex w-fit items-center gap-sm border-b py-sm">
      {icon ? <Icon icon={icon} size="lg" className="text-secondary" /> : null}
      <span>{children}</span>
    </li>
  )
}

/** The text of a block that has nothing to show yet. The block itself always stays on the page. */
function Empty({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <p className="text-body">{children}</p>
}

/** The public organisation page: a header with the logo and key facts, then the details in blocks. */
export function OrganisationView({ org, countryNames, actions, offers, players }: Props): React.JSX.Element {
  const countryText = org.address.country ? countryNames[org.address.country] : null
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
  /** Brands have no coaches, training days, grounds, pathways, seasons or results, so those blocks are left out. */
  const hasSportsFields = org.type !== 'BRAND'
  const extraFacts: [string, LucideIcon, string | null][] = [
    ['Founded', CalendarDays, org.foundedYear?.toString() ?? null],
    ['Level', Layers, org.level],
    ['Industry', Briefcase, org.industry],
  ]

  return (
    <>
      <header className="relative overflow-hidden py-4xl">
        <Image
          src="/images/organisations/hero-goalposts.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-bottom"
        />
        <Container className="relative flex justify-end">
          <div className="bg-white grid w-full gap-xl p-lg md:p-3xl lg:w-3/5 lg:grid-cols-7">
            <div className="flex flex-col gap-md lg:col-span-5">
              <div className="flex flex-col gap-sm">
                <p className="text-eyebrow">{org.typeLabel}</p>
                <h1 className="text-title">{org.name}</h1>
                <TitleBar narrow />
              </div>
              <ul className="flex flex-col">
                {org.registrationNumber ? (
                  <HeroFact icon={Building2}>Registration No : {org.registrationNumber}</HeroFact>
                ) : null}
                {countryText ? <HeroFact icon={Globe}>Country : {countryText}</HeroFact> : null}
                {org.leagues.length > 0 ? <HeroFact icon={Trophy}>League : {org.leagues.join(', ')}</HeroFact> : null}
                {org.officialPhone ? <HeroFact icon={Phone}>Phone : {org.officialPhone}</HeroFact> : null}
                {org.officialEmail ? <HeroFact icon={Mail}>Email : {org.officialEmail}</HeroFact> : null}
                {extraFacts.map(([label, icon, value]) =>
                  value ? (
                    <HeroFact key={label} icon={icon}>
                      {label} : {value}
                    </HeroFact>
                  ) : null,
                )}
              </ul>
              <div className="flex flex-wrap gap-sm">
                {actions}
                {org.website ? (
                  <LinkButton href={org.website} rel="noopener noreferrer" target="_blank" variant="ghost">
                    Visit website
                  </LinkButton>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col gap-lg lg:col-span-2 lg:pt-xl">
              <div className="aspect-square w-full max-w-sidebar self-center">
                <OrganisationLogo fileId={org.logoFileId} name={org.name} className="size-full" />
              </div>
              {org.social.length > 0 ? (
                <div className="flex flex-col gap-sm">
                  <h2 className="text-h3 border-heading flex items-center gap-xs border-b pb-xs">
                    <Icon icon={MessagesSquare} size="lg" />
                    Socials:
                  </h2>
                  <SocialLinks links={org.social} />
                </div>
              ) : null}
            </div>
          </div>
        </Container>
      </header>

      {/* grid-cols-1 and min-w-0: on a phone the column is as wide as the screen. Without them it grows to fit the
          widest card of the players carousel and the whole page scrolls sideways. */}
      <Container className="grid grid-cols-1 items-start gap-lg px-lg py-3xl lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-lg lg:col-span-2">
          <ProfileSection title="About">
            {org.descriptionHtml ? (
              /* The only place stored HTML is rendered: it was cleaned by sanitize-html when it was saved. */
              <div className="rich-text text-body" dangerouslySetInnerHTML={{ __html: org.descriptionHtml }} />
            ) : (
              <Empty>No bio added</Empty>
            )}
          </ProfileSection>

          {players}

          {hasSportsFields ? (
            <ProfileSection title="Coaches">
              {org.coaches.length > 0 ? (
                <ul className="grid grid-cols-1 gap-md md:grid-cols-2">
                  {org.coaches.map((c) => (
                    <CoachCard key={c.id} coach={c} />
                  ))}
                </ul>
              ) : (
                <Empty>No coach added</Empty>
              )}
            </ProfileSection>
          ) : null}

          {offers}

          {hasSportsFields ? (
            <div className="grid grid-cols-1 items-stretch gap-lg md:grid-cols-2">
              <ProfileSection title="Seasons">
                {org.seasons.length > 0 ? (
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
                ) : (
                  <Empty>Season layout not provided</Empty>
                )}
              </ProfileSection>

              <ProfileSection title="Previous results">
                {org.previousResults ? (
                  <p className="text-body whitespace-pre-line">{org.previousResults}</p>
                ) : (
                  <Empty>No previous results added</Empty>
                )}
              </ProfileSection>
            </div>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-col gap-lg">
          <ProfileSection title="Address">
            {org.placeId ? (
              <MapEmbed
                placeId={org.placeId}
                address={addressText || org.mapAddress || ''}
                title={`Map of ${org.name}`}
              />
            ) : org.latitude !== null && org.longitude !== null ? (
              <MapEmbed
                latitude={org.latitude}
                longitude={org.longitude}
                address={addressText}
                title={`Map of ${org.name}`}
              />
            ) : addressText ? (
              <MapEmbed query={addressText} address={addressText} title={`Map of ${org.name}`} />
            ) : (
              <Empty>No address added</Empty>
            )}
          </ProfileSection>

          <ProfileSection title="Managers">
            {org.managers.length > 0 ? (
              <ul className="flex flex-wrap gap-xs">
                {org.managers.map((m) => (
                  <li key={m.id} className="bg-surface text-label px-sm py-2xs rounded-pill">
                    {m.name}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No manager added</Empty>
            )}
          </ProfileSection>

          {hasSportsFields ? (
            <>
              <ProfileSection title="Training days">
                {org.trainingSessions.length > 0 ? (
                  <FactList
                    items={org.trainingSessions.map((s) => [
                      dayLabels[s.day] ?? s.day,
                      `${s.startTime} to ${s.endTime}`,
                    ])}
                  />
                ) : (
                  <Empty>Training days not provided</Empty>
                )}
              </ProfileSection>

              <ProfileSection title="Playing ground">
                {org.playingGround ? (
                  <MapEmbed
                    placeId={org.playingGround.placeId ?? undefined}
                    latitude={org.playingGround.latitude ?? undefined}
                    longitude={org.playingGround.longitude ?? undefined}
                    query={org.playingGround.text}
                    address={org.playingGround.text}
                    title="Playing ground map"
                  />
                ) : (
                  <Empty>No playing ground added</Empty>
                )}
              </ProfileSection>

              <ProfileSection title="Training ground">
                {org.trainingGround ? (
                  <MapEmbed
                    placeId={org.trainingGround.placeId ?? undefined}
                    latitude={org.trainingGround.latitude ?? undefined}
                    longitude={org.trainingGround.longitude ?? undefined}
                    query={org.trainingGround.text}
                    address={org.trainingGround.text}
                    title="Training ground map"
                  />
                ) : (
                  <Empty>No training ground added</Empty>
                )}
              </ProfileSection>

              <ProfileSection title="College and university pathways">
                {org.pathways.length > 0 ? (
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
                ) : (
                  <Empty>No pathway added</Empty>
                )}
              </ProfileSection>
            </>
          ) : null}
        </aside>
      </Container>
    </>
  )
}
