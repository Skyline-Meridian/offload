'use client'

import { TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { tones } from '@/components/dashboard/tones'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

type Week = { week: string; PLAYER: number; MANAGER: number }

/** Registrations per week for the last 12 weeks, players and managers (ADM-5.1). */
export function RegistrationsChart({ data }: { data: Week[] }): React.JSX.Element {
  const rows = data.map((d) => ({ week: d.week.slice(5), Players: d.PLAYER, Managers: d.MANAGER }))
  return (
    <figure className="bg-surface flex flex-col gap-sm p-md">
      <figcaption className="flex items-center gap-xs">
        <span className={cn('flex size-avatar-sm items-center justify-center', tones.accent.tile)}>
          <Icon icon={TrendingUp} size="md" />
        </span>
        <span className="text-h4">Registrations per week</span>
      </figcaption>
      <div
        role="img"
        aria-label={`Registrations per week for the last 12 weeks: ${rows.map((r) => `${r.week} ${r.Players} players, ${r.Managers} managers`).join('; ')}`}
        className="bg-white border-thin border-border w-full p-md"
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
