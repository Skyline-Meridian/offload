'use client'

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type Week = { week: string; PLAYER: number; MANAGER: number }

/** Registrations per week for the last 12 weeks, players and managers (ADM-5.1). */
export function RegistrationsChart({ data }: { data: Week[] }): React.JSX.Element {
  const rows = data.map((d) => ({ week: d.week.slice(5), Players: d.PLAYER, Managers: d.MANAGER }))
  return (
    <figure className="flex flex-col gap-xs">
      <figcaption className="text-h5">Registrations per week</figcaption>
      <div
        role="img"
        aria-label={`Registrations per week for the last 12 weeks: ${rows.map((r) => `${r.week} ${r.Players} players, ${r.Managers} managers`).join('; ')}`}
        className="w-full"
      >
        <ResponsiveContainer width="100%" aspect={2}>
          <BarChart data={rows}>
            <CartesianGrid stroke="var(--color-border)" />
            <XAxis dataKey="week" stroke="var(--color-text)" />
            <YAxis allowDecimals={false} stroke="var(--color-text)" />
            <Tooltip />
            <Legend />
            <Bar dataKey="Players" stackId="a" fill="var(--color-accent)" />
            <Bar dataKey="Managers" stackId="a" fill="var(--color-secondary)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
