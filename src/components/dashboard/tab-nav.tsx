import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'

type Tab = { key: string; label: string; count?: number }

/** Tabs that are plain links, so each tab has its own address (`?tab=clubs`). */
export function TabNav({
  label,
  basePath,
  tabs,
  active,
}: {
  label: string
  basePath: string
  tabs: Tab[]
  active: string
}): React.JSX.Element {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-md">
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={`${basePath}?tab=${tab.key}`}
              aria-current={tab.key === active ? 'page' : undefined}
              className={cn(
                'text-button inline-flex items-center gap-2xs',
                tab.key === active ? 'text-accent' : 'text-heading',
              )}
            >
              {tab.label}
              {tab.count ? <Badge variant="accent">{tab.count}</Badge> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
