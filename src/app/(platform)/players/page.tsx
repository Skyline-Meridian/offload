import type { Metadata } from 'next'

import { LoginRequired, SubscriptionRequired, VerificationRequired } from '@/components/gates'
import { DirectoryHeader } from '@/components/layout/directory-header'
import { NoPlayers, PlayerFilters } from '@/components/players/player-filters'
import { PlayerDirectory } from '@/components/players/player-directory'
import { ActiveFilters } from '@/components/shared/active-filters'
import { DirectoryLayout } from '@/components/shared/directory-layout'
import { activeFilterChips, chipLabel, requestParams } from '@/lib/active-filters'
import { contractYearChoices } from '@/lib/format/age'
import { messages } from '@/lib/messages'
import { routes } from '@/lib/routes'
import { parsePlayerFilters, toSearchParams } from '@/lib/validation/player'
import { getPlayerReferenceData, searchPlayers } from '@/server/dal/players'
import { getViewer } from '@/server/dal/viewer'
import { playersGate } from '@/server/policies/players'

export const metadata: Metadata = { title: 'Players' }

const listKeys = ['anyPosition', 'nationality', 'eligible', 'qualification', 'rugbyCode', 'skills']

const rangeTitles: Record<string, string> = {
  age: 'Age',
  height: 'Height',
  weight: 'Weight',
  maxSpeed: 'Max speed',
  broadJump: 'Broad jump',
  test1200: '1200 m time',
  cmj: 'CMJ',
  bench1rm: 'Bench press 1RM',
  squat1rm: 'Squat 1RM',
}

const codeLabels = new Map([
  ['LEAGUE_ONLY', 'League only'],
  ['UNION_ONLY', 'Union only'],
  ['BOTH', 'Both'],
])

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  const gate = playersGate(viewer)
  if (gate === 'login') return <LoginRequired next={routes.players} />
  if (gate === 'verification') return <VerificationRequired isEmailVerified={viewer?.user.isEmailVerified ?? false} />
  if (gate === 'subscription') return <SubscriptionRequired message={messages.playersNeedSubscription} />

  const query = await searchParams
  const filters = parsePlayerFilters(query)
  const [page, reference] = await Promise.all([searchPlayers(filters), getPlayerReferenceData()])
  const contractYears = contractYearChoices(new Date())
  const params = Object.fromEntries(toSearchParams(filters))

  const positions = reference.positions.map((p) => ({ value: p.id, label: p.label }))
  const skills = reference.skills.map((s) => ({ value: s.id, label: s.label }))
  const qualifications = reference.qualifications.map((q) => ({ value: q.id, label: q.label }))
  const countries = reference.countries.map((c) => ({ value: c.code, label: c.name }))
  const names = (list: { value: string; label: string }[]) => new Map(list.map((o) => [o.value, o.label]))

  const chips = activeFilterChips(routes.players, requestParams(query, listKeys), (name, value) => {
    switch (name) {
      case 'q':
        return chipLabel('Search', value)
      case 'club':
        return chipLabel('Club', value)
      case 'primaryPosition':
        return chipLabel('Primary position', value, names(positions))
      case 'anyPosition':
        return chipLabel('Position', value, names(positions))
      case 'nationality':
        return chipLabel('Nationality', value.toUpperCase(), names(countries))
      case 'eligible':
        return chipLabel('Eligible', value.toUpperCase(), names(countries))
      case 'qualification':
        return chipLabel('Qualification', value, names(qualifications))
      case 'rugbyCode':
        return chipLabel('Code', value, codeLabels)
      case 'skills':
        return chipLabel('Skill', value, names(skills))
      case 'skillsMode':
        return 'All chosen skills'
      case 'capped':
        return chipLabel('Capped', value === 'yes' ? 'Yes' : 'No')
      case 'keenToRelocate':
        return chipLabel('Keen to relocate', value === 'yes' ? 'Yes' : 'No')
      case 'retired':
        return chipLabel('Retired', value === 'yes' ? 'Yes' : 'No')
      case 'brandPartnership':
        return chipLabel('Brand partnerships', value === 'yes' ? 'Yes' : 'No')
      case 'contractYear':
        return chipLabel('Contract ends in', value)
      case 'academicInterest':
        return chipLabel('Academic interests', value === 'yes' ? 'Yes' : 'No')
      case 'graduated':
        return chipLabel('Graduated', value === 'yes' ? 'Yes' : 'No')
      default: {
        const range = /^(\w+?)(Min|Max)$/.exec(name)
        const title = range ? rangeTitles[range[1]!] : undefined
        return range && title ? `${title} ${range[2] === 'Min' ? 'from' : 'to'} ${value}` : null
      }
    }
  })

  return (
    <main>
      <DirectoryHeader title="Players" image="/images/directories/running.png" focus="top" />
      <DirectoryLayout
        filters={
          <PlayerFilters
            filters={filters}
            positions={positions}
            skills={skills}
            qualifications={qualifications}
            countries={countries}
            contractYears={contractYears}
          />
        }
      >
        <ActiveFilters
          summary={`${page.total} ${page.total === 1 ? 'player' : 'players'}`}
          chips={chips}
          clearHref={routes.players}
        />
        {page.players.length === 0 ? (
          <NoPlayers />
        ) : (
          <PlayerDirectory
            key={JSON.stringify(params)}
            initialPlayers={page.players}
            initialCursor={page.nextCursor}
            params={params}
          />
        )}
      </DirectoryLayout>
    </main>
  )
}
