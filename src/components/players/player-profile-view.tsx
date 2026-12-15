import { Cake, Flag, type LucideIcon } from 'lucide-react'

import { PlayerPhoto } from '@/components/players/player-photo'
import { Container } from '@/components/layout/container'
import { BrandLogoLink } from '@/components/shared/brand-logo-link'
import { OrganisationLink } from '@/components/shared/organisation-link'
import { ChipList, FactList, ProfileSection, StatTile } from '@/components/shared/profile-section'
import { SocialLinks } from '@/components/shared/social-links'
import { LinkButton } from '@/components/ui/button'
import { CapIcon } from '@/components/ui/cap-icon'
import { Icon } from '@/components/ui/icon'
import { formatDate, formatMonthYear } from '@/lib/format/date'
import { embedUrl, parseVideoUrl } from '@/lib/format/video'
import { routes } from '@/lib/routes'
import type { PlayerProfileData as ProfileData } from '@/lib/view-models/players'

type Props = {
  profile: ProfileData
  canMessage: boolean
  canViewCv: boolean
  /** Country names by code, so the page shows names. */
  countryNames: Record<string, string>
  isOwn: boolean
  /** Shown beside the buttons for a manager of a brand: the "Add to my brand" button. */
  brandAction?: React.ReactNode
}

function Video({ url, title }: { url: string; title: string }): React.JSX.Element | null {
  const parsed = parseVideoUrl(url)
  if (!parsed) return null
  return (
    <div className="relative aspect-video w-full">
      <iframe
        src={embedUrl(parsed)}
        title={title}
        loading="lazy"
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 size-full"
      />
    </div>
  )
}

function MetaLine({ icon, children }: { icon: LucideIcon; children: React.ReactNode }): React.JSX.Element {
  return (
    <li className="text-body flex items-center gap-xs">
      <Icon icon={icon} size="md" className="text-accent" />
      <span>{children}</span>
    </li>
  )
}

/** One heading with its line under it and the value, in the header. */
function SideBlock({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section className="flex flex-col gap-sm">
      <h2 className="text-h5 border-border border-b pb-xs">{title}</h2>
      {children}
    </section>
  )
}

/** The text shown in a side block when there is nothing to show. */
function None({
  children,
  align = 'center',
}: {
  children: React.ReactNode
  align?: 'center' | 'left'
}): React.JSX.Element {
  return <p className={align === 'left' ? 'text-hint' : 'text-hint text-center'}>{children}</p>
}

/** The player profile: a header with the photo, name and key facts, then the details in blocks. */
export function PlayerProfileView({
  profile,
  canMessage,
  canViewCv,
  countryNames,
  isOwn,
  brandAction,
}: Props): React.JSX.Element {
  const country = (code: string): string => countryNames[code] ?? code
  const eligible = profile.countries.filter((c) => c.kind === 'ELIGIBLE').map((c) => country(c.country))
  const capped = profile.countries.filter((c) => c.kind === 'CAPPED').map((c) => country(c.country))
  const soft = profile.skills.filter((s) => s.skill.kind === 'SOFT').map((s) => s.skill.label)
  const game = profile.skills.filter((s) => s.skill.kind === 'GAME').map((s) => s.skill.label)
  const socials = [
    ['Instagram', profile.instagramUrl],
    ['YouTube', profile.youtubeUrl],
    ['LinkedIn', profile.linkedinUrl],
    ['Facebook', profile.facebookUrl],
    ['X', profile.xUrl],
  ]
    .filter((s): s is [string, string] => Boolean(s[1]))
    .map(([label, url]) => ({ label, url }))
  // Where the player is now: with the page of the organisation when it is on Offload, else with the text she typed.
  const current = (org: ProfileData['currentClub'], text: string | null, none: string): React.JSX.Element => {
    const name = org?.name ?? text
    if (!name) return <None>{none}</None>
    return (
      <ul>
        <OrganisationLink
          name={name}
          logoFileId={org?.logoFileId ?? null}
          href={org ? routes.orgPage(org.type, org.slug) : null}
        />
      </ul>
    )
  }
  const nationalities = profile.nationalities.map(country).join(', ')
  const stats: [string, React.ReactNode][] = [
    ['Height', profile.heightCm ? `${profile.heightCm} cm` : null],
    ['Weight', profile.weightKg ? `${profile.weightKg} kg` : null],
  ]
  const shownStats = stats.filter(([, v]) => v !== null)
  // A measurement stored as 0 means "not measured", so it is left out like an empty one.
  const measured = (value: { toString(): string } | null, unit: string): string | null =>
    value !== null && Number(value.toString()) > 0 ? `${value} ${unit}` : null
  const conditioning: [string, string | null][] = [
    ['Max speed', measured(profile.maxSpeedMs, 'm/s')],
    ['Broad jump', measured(profile.broadJumpCm, 'cm')],
    ['1200 m', measured(profile.test1200Sec, 's')],
    ['CMJ', measured(profile.cmjCm, 'cm')],
    ['Bench press 1RM', measured(profile.bench1rmKg, 'kg')],
    ['Squat 1RM', measured(profile.squat1rmKg, 'kg')],
  ]
  const hasConditioning = conditioning.some(([, v]) => v !== null)

  return (
    <>
      <header className="bg-surface py-3xl">
        <Container className="grid items-start gap-lg px-lg lg:grid-cols-4">
          <div className="grid items-start gap-xl md:grid-cols-5 lg:col-span-3">
            <PlayerPhoto
              pictureFileId={profile.pictureFileId}
              alt={profile.name}
              variant="header"
              sizes="(min-width: 1025px) 30vw, 100vw"
              priority
              hasEqp={profile.qualifications.some((q) => q.qualification.id === 'eqp')}
              hasJiff={profile.qualifications.some((q) => q.qualification.id === 'jiff')}
              isContractEndingSoon={profile.isContractEndingSoon}
              isRetired={profile.isRetired}
              className="aspect-4/5 w-full md:col-span-2"
            />
            <div className="flex flex-col gap-md md:col-span-3">
              <div className="flex flex-col gap-xs">
                {profile.primaryPosition ? <p className="text-eyebrow">{profile.primaryPosition.label}</p> : null}
                <h1 className="text-title">{profile.name}</h1>
              </div>
              <ul className="flex flex-col gap-xs">
                {nationalities ? <MetaLine icon={Flag}>{nationalities}</MetaLine> : null}
                {profile.age !== null ? <MetaLine icon={Cake}>{profile.age} years old</MetaLine> : null}
                {profile.isCapped ? (
                  <MetaLine icon={CapIcon}>
                    {profile.totalCaps !== null ? `${profile.totalCaps} caps` : 'Capped'}
                  </MetaLine>
                ) : null}
              </ul>
              {shownStats.length > 0 ? (
                <dl className="flex flex-wrap gap-xs">
                  {shownStats.map(([label, value]) => (
                    <StatTile key={label} label={label} value={value} />
                  ))}
                </dl>
              ) : null}
              <div className="grid items-start gap-md md:grid-cols-2">
                <SideBlock title="Your Brands">
                  {profile.brands.length > 0 ? (
                    <ul className="flex flex-wrap gap-md">
                      {profile.brands.map((brand) => (
                        <BrandLogoLink
                          key={brand.slug}
                          name={brand.name}
                          logoFileId={brand.logoFileId}
                          href={routes.orgPage(brand.type, brand.slug)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <None align="left">No brands</None>
                  )}
                </SideBlock>
                <SideBlock title="Socials">
                  {socials.length > 0 ? <SocialLinks links={socials} /> : <None align="left">No socials</None>}
                </SideBlock>
              </div>
              <div className="flex flex-wrap gap-sm">
                {canMessage ? <LinkButton href={`${routes.messages}?to=${profile.userId}`}>Message</LinkButton> : null}
                {profile.cvFileId && canViewCv ? (
                  <LinkButton href={routes.file(profile.cvFileId)} target="_blank" variant="ghost">
                    Download CV
                  </LinkButton>
                ) : null}
                {brandAction}
                {isOwn ? (
                  <LinkButton href={`${routes.dashboard}/profile`} variant="ghost">
                    Edit my profile
                  </LinkButton>
                ) : null}
              </div>
            </div>
          </div>

          <aside className="bg-white border-thin border-border flex flex-col gap-lg p-md">
            <SideBlock title="Current Club">
              {current(profile.currentClub, profile.currentClubText, 'No current club')}
            </SideBlock>
            <SideBlock title="Current Union">
              {current(profile.currentUnion, profile.currentUnionText, 'No current union')}
            </SideBlock>
            <SideBlock title="Current College / University">
              {current(profile.currentInstitution, profile.currentInstitutionText, 'No College / University')}
            </SideBlock>
          </aside>
        </Container>
      </header>

      <Container className="grid items-start gap-lg px-lg py-3xl lg:grid-cols-3">
        <div className="flex flex-col gap-lg lg:col-span-2">
          <ProfileSection title="Biography">
            <p className="text-body whitespace-pre-line">{profile.bio ?? 'Details not provided'}</p>
          </ProfileSection>

          <ProfileSection title="Eligibility and caps">
            <ChipList label="Eligible to play for" items={eligible} />
            <FactList
              emptyText=""
              columns={2}
              items={[
                ['Capped', profile.isCapped ? 'Yes' : 'No'],
                ...(profile.isCapped
                  ? ([
                      ['Capped for', capped.join(', ')],
                      ['Age groups', profile.ageGroups.map((a) => a.ageGroup).join(', ')],
                      ['First cap', profile.firstCap ? formatDate(profile.firstCap) : null],
                      ['Last cap', profile.lastCap ? formatDate(profile.lastCap) : null],
                      ['Total caps', profile.totalCaps?.toString() ?? null],
                    ] as [string, React.ReactNode][])
                  : []),
              ]}
            />
          </ProfileSection>

          <ProfileSection title="Club history">
            {profile.clubHistory.length === 0 ? (
              <p className="text-body">No club history added</p>
            ) : (
              <ol className="border-border flex flex-col gap-md border-l pl-md">
                {profile.clubHistory.map((h) => (
                  <li key={h.id} className="relative flex flex-col gap-2xs">
                    <span
                      className="bg-accent size-icon-sm absolute top-2xs -left-lg rounded-full"
                      aria-hidden="true"
                    />
                    <p className="text-h5">{h.clubName}</p>
                    <p className="text-hint">
                      {h.startDate ? formatMonthYear(h.startDate) : '?'} to{' '}
                      {h.endDate ? formatMonthYear(h.endDate) : 'present'}
                    </p>
                    {h.coaches ? <p className="text-body">Coaches: {h.coaches}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </ProfileSection>

          {hasConditioning ? (
            <ProfileSection title="Strength and conditioning">
              <FactList items={conditioning} columns={3} />
            </ProfileSection>
          ) : null}

          <ProfileSection title="Achievements">
            {profile.achievements.length === 0 ? (
              <p className="text-body">No achievements added</p>
            ) : (
              <ul className="flex flex-col gap-xs">
                {profile.achievements.map((a) => (
                  <li key={a.id} className="text-body flex items-baseline justify-between gap-md">
                    <span>{a.title}</span>
                    {a.year ? <span className="text-hint">{a.year}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </ProfileSection>

          <ProfileSection title="Highlight video">
            {profile.highlightVideoUrl ? (
              <Video url={profile.highlightVideoUrl} title={`${profile.name} highlight video`} />
            ) : (
              <p className="text-body">No highlight video added</p>
            )}
          </ProfileSection>

          <ProfileSection title="Featured videos">
            {profile.featuredVideos.length === 0 ? (
              <p className="text-body">No featured videos added</p>
            ) : (
              <ul className="grid gap-md md:grid-cols-2">
                {profile.featuredVideos.map((v) => (
                  <li key={v.id} className="flex flex-col gap-2xs">
                    <Video url={v.youtubeUrl} title={`${profile.name} featured video`} />
                    {v.howToIdentify ? <p className="text-hint">How to identify me: {v.howToIdentify}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </ProfileSection>
        </div>

        <aside className="flex flex-col gap-lg">
          <ProfileSection title="Playing details">
            <FactList
              items={[
                ['Primary position', profile.primaryPosition?.label],
                ['Secondary position', profile.secondaryPosition?.label],
                ['Other position', profile.otherPosition?.label],
                ['Contract ends', profile.contractEndDate ? formatDate(profile.contractEndDate) : null],
                [
                  'Rugby code',
                  profile.rugbyCode
                    ? {
                        LEAGUE_ONLY: 'Rugby league',
                        UNION_ONLY: 'Rugby union',
                        BOTH: 'Rugby league and rugby union',
                      }[profile.rugbyCode]
                    : null,
                ],
                ['Strengths', profile.strengths],
                ['Areas to work on', profile.workOns],
              ]}
            />
          </ProfileSection>

          <ProfileSection title="Preferences">
            <FactList
              items={[
                ['Keen to relocate', profile.isKeenToRelocate ? 'Yes' : 'No'],
                ['Open to brand partnerships', profile.isOpenToBrandPartnership ? 'Yes' : 'No'],
                ['Colour personality', profile.colourPersonality],
              ]}
            />
          </ProfileSection>

          <ProfileSection title="Qualifications and skills">
            {profile.qualifications.length === 0 && soft.length === 0 && game.length === 0 ? (
              <p className="text-body">Details not provided</p>
            ) : null}
            <ChipList label="Qualifications" items={profile.qualifications.map((q) => q.qualification.label)} />
            <ChipList label="Soft skills" items={soft} />
            <ChipList label="Game skills" items={game} />
          </ProfileSection>
        </aside>
      </Container>
    </>
  )
}
