import { Building2, ExternalLink, Globe, Mail, MessagesSquare, Phone, type LucideIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { TitleBar } from '@/components/content/section-title'
import { Container } from '@/components/layout/container'
import { CoachCard } from '@/components/organisations/coach-card'
import { MapEmbed } from '@/components/shared/map-embed'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { SocialLinks } from '@/components/shared/social-links'
import { ChipList, FactList, ProfileSection } from '@/components/shared/profile-section'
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
  const plainFacts: [string, string | null][] = [
    ['League', org.leagues.length > 0 ? org.leagues.join(', ') : null],
    ['Founded', org.foundedYear?.toString() ?? null],
    ['Level', org.level],
    ['Industry', org.industry],
  ]

  return (
    <>
      <header className="relative overflow-hidden py-4xl">
        <Image
          src="/images/organisations/hero-background.png"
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
                <h1 className="text-h1">{org.name}</h1>
                <TitleBar narrow />
              </div>
              <ul className="flex flex-col">
                {org.registrationNumber ? (
                  <HeroFact icon={Building2}>Registration No : {org.registrationNumber}</HeroFact>
                ) : null}
                {countryText ? <HeroFact icon={Globe}>Country : {countryText}</HeroFact> : null}
                {plainFacts.map(([label, value]) =>
                  value ? (
                    <HeroFact key={label}>
                      {label} : {value}
                    </HeroFact>
                  ) : null,
                )}
                {org.officialPhone ? <HeroFact icon={Phone}>Phone : {org.officialPhone}</HeroFact> : null}
                {org.officialEmail ? <HeroFact icon={Mail}>Email : {org.officialEmail}</HeroFact> : null}
                {org.website ? (
                  <HeroFact icon={ExternalLink}>
                    <a href={org.website} className="text-link" rel="noopener noreferrer" target="_blank">
                      {org.website}
                    </a>
                  </HeroFact>
                ) : null}
              </ul>
              {actions ? <div className="flex flex-wrap gap-sm">{actions}</div> : null}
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
              <SocialLinks links={org.social} />
            </ProfileSection>
          ) : null}
        </aside>
      </Container>
    </>
  )
}
