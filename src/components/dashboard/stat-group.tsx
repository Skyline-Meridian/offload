import Link from 'next/link'

import { Card } from '@/components/ui/card'

export type Stat = { label: string; value: number | string; href?: string }

/** A titled group of figures. A figure with a link opens the matching filtered list (ADM-5.2). */
export function StatGroup({ title, stats }: { title: string; stats: Stat[] }): React.JSX.Element {
  return (
    <section className="flex flex-col gap-xs">
      <h2 className="text-h4">{title}</h2>
      <ul className="grid gap-sm md:grid-cols-3">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Card className="gap-2xs">
              <span className="text-h3">{stat.value}</span>
              {stat.href ? (
                <Link href={stat.href} className="text-link">
                  {stat.label}
                </Link>
              ) : (
                <span className="text-body">{stat.label}</span>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
