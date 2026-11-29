import { CalendarDays } from 'lucide-react'

import { Icon } from '@/components/ui/icon'
import { splitTeams, type LeagueTable as LeagueTableData } from '@/content/leagues'

type Props = {
  table: LeagueTableData
}

/** The leagues of one country: a card for each league with its season and a chip for each team. */
export function LeagueTable({ table }: Props): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-sm">
      {table.rows.map((row) => {
        const teams = splitTeams(row.teams)
        return (
          <li
            key={row.league}
            className="bg-white border-thin border-border transition-fast hover:border-accent flex flex-col gap-sm p-md md:flex-row md:gap-lg md:p-lg"
          >
            <div className="flex flex-col items-start gap-xs md:w-menu-wide md:shrink-0">
              <h3 className="text-h4">{row.league}</h3>
              <p className="text-accent-label bg-accent-surface text-accent px-xs py-2xs rounded-pill flex items-center gap-2xs">
                <Icon icon={CalendarDays} size="sm" />
                <span className="sr-only">Season: </span>
                {row.dates}
              </p>
            </div>
            <div className="md:border-border flex flex-1 flex-col gap-xs md:border-l md:pl-lg">
              <h4 className="text-h5">Teams</h4>
              <ul className="flex flex-wrap content-start gap-xs">
                {teams.map((team) => (
                  <li key={team} className="bg-surface text-chip px-sm py-2xs rounded-pill">
                    {team}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
