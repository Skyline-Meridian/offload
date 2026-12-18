import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { tones, type Tone } from '@/components/dashboard/tones'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

export type Stat = { label: string; value: number | string; href?: string }

type Props = {
  title: string
  stats: Stat[]
  icon: LucideIcon
  tone: Tone
  /** Figures per row from large screens: 3 by default, 2 for a narrow group or four figures. */
  columns?: 2 | 3
}

/** A titled group of figures, each in its own card. A figure with a link opens the matching filtered list (ADM-5.2). */
export function StatGroup({ title, stats, icon, tone, columns = 3 }: Props): React.JSX.Element {
  const colours = tones[tone]
  return (
    <section className="bg-surface flex flex-col gap-sm p-md">
      <div className="flex items-center gap-xs">
        <span className={cn('flex size-avatar-sm items-center justify-center', colours.tile)}>
          <Icon icon={icon} size="md" />
        </span>
        <h2 className="text-h4">{title}</h2>
      </div>
      <ul className={cn('grid gap-sm md:grid-cols-2', columns === 3 && 'lg:grid-cols-3')}>
        {stats.map((stat) => (
          <li key={stat.label} className="bg-white border-thin border-border flex">
            <span className={cn('w-2xs shrink-0', colours.strip)} aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-2xs p-md">
              <span className="text-h3">{stat.value}</span>
              {stat.href ? (
                <Link href={stat.href} className="text-link">
                  {stat.label}
                </Link>
              ) : (
                <span className="text-body">{stat.label}</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
