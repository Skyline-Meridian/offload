'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Container } from '@/components/layout/container'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'
import type { MenuSection } from '@/lib/dashboard-menu'
import { routes } from '@/lib/routes'

function isActive(pathname: string, href: string, match?: string): boolean {
  if (href === routes.dashboard) return pathname === href
  const prefix = match ?? href
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/** The dashboard menu, built on the server from the viewer. The current page is marked for screen readers (ADM-1.1). */
export function DashboardMenu({ sections }: { sections: MenuSection[] }): React.JSX.Element {
  const pathname = usePathname()
  return (
    <nav aria-label="Dashboard" className="bg-surface">
      <Container className="flex flex-col gap-xs py-sm">
        {sections.map((section) => (
          <div key={section.id} className="flex flex-col gap-2xs md:flex-row md:items-center md:gap-md">
            <p className="text-eyebrow md:min-w-menu">{section.label}</p>
            <ul className="flex flex-wrap gap-x-md gap-y-2xs">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn('text-body inline-flex items-center gap-2xs', active && 'text-heading')}
                    >
                      {item.label}
                      {item.count ? <Badge variant="accent">{item.count}</Badge> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </Container>
    </nav>
  )
}
