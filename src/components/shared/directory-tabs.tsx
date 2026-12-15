import Link from 'next/link'

import { cn } from '@/lib/cn'

export type DirectoryTab = { key: string; label: string; href: string }

/** Tabs across the top of the results, as on the WordPress archives: the current one orange, the others grey. Each is a link. */
export function DirectoryTabs({
  label,
  tabs,
  active,
}: {
  label: string
  tabs: DirectoryTab[]
  active: string
}): React.JSX.Element {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-xs lg:flex-row">
        {tabs.map((tab) => (
          <li key={tab.key} className="min-w-0 flex-1">
            <Link
              href={tab.href}
              aria-current={tab.key === active ? 'page' : undefined}
              className={cn(
                'text-button transition-fast block px-sm py-sm text-center hover:no-underline',
                tab.key === active ? 'bg-accent text-surface' : 'bg-surface text-text-light hover:text-accent',
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
