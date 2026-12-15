import { X } from 'lucide-react'
import Link from 'next/link'

import { Icon } from '@/components/ui/icon'
import type { FilterChip } from '@/lib/active-filters'

/** The result count and the filters in use. Each chip removes its own filter. */
export function ActiveFilters({
  summary,
  chips,
  clearHref,
}: {
  summary: string
  chips: FilterChip[]
  clearHref: string
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-xs" role="status">
      <p className="text-label">{summary}</p>
      {chips.length > 0 ? (
        <ul className="flex flex-wrap items-center gap-xs">
          {chips.map((chip) => (
            <li key={chip.href}>
              <Link
                href={chip.href}
                className="text-label bg-accent-surface border-thin border-accent transition-fast hover:bg-accent hover:text-surface inline-flex items-center gap-2xs px-xs py-2xs hover:no-underline"
              >
                {chip.label}
                <Icon icon={X} size="sm" />
                <span className="sr-only">Remove this filter</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={clearHref} className="text-link">
              Clear all
            </Link>
          </li>
        </ul>
      ) : null}
    </div>
  )
}
