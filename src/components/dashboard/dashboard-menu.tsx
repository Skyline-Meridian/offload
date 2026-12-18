'use client'

import { LogOut, Menu, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { logout } from '@/actions/auth'
import { menuIcons } from '@/components/dashboard/menu-icons'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'
import type { MenuSection } from '@/lib/dashboard-menu'
import { routes } from '@/lib/routes'

export type MenuUser = { name: string; roleLabel: string; pictureFileId: string | null }

function isActive(pathname: string, href: string, match?: string): boolean {
  if (href === routes.dashboard) return pathname === href
  const prefix = match ?? href
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/**
 * The dashboard sidebar, built on the server from the viewer. On small screens it sits above the page and opens
 * with a button. The current page is marked for screen readers (ADM-1.1).
 */
export function DashboardMenu({ sections, user }: { sections: MenuSection[]; user: MenuUser }): React.JSX.Element {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  return (
    <nav aria-label="Dashboard" className="on-dark bg-heading lg:w-sidebar lg:shrink-0">
      <div className="flex items-center justify-between gap-sm p-md">
        <div className="flex min-w-0 items-center gap-sm">
          <UserAvatar fileId={user.pictureFileId} name={user.name} size="md" />
          <div className="flex min-w-0 flex-col">
            <span className="text-h5 truncate">{user.name}</span>
            <span className="text-hint truncate">{user.roleLabel}</span>
          </div>
        </div>
        <button
          type="button"
          className="text-white lg:hidden"
          aria-expanded={open}
          aria-controls="dashboard-menu"
          aria-label={open ? 'Close the dashboard menu' : 'Open the dashboard menu'}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon icon={open ? X : Menu} size="lg" />
        </button>
      </div>

      <div id="dashboard-menu" className={cn('flex-col gap-md pb-md', open ? 'flex' : 'hidden', 'lg:flex')}>
        {sections.map((section) => (
          <div key={section.id} className="flex flex-col gap-2xs">
            <p className="text-accent-label text-text-light px-md">{section.label}</p>
            <ul className="flex flex-col">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'text-body transition-fast flex items-center gap-xs px-md py-xs',
                        active ? 'bg-accent' : 'hover:bg-text',
                      )}
                    >
                      <Icon icon={menuIcons[item.icon]} size="md" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.count ? <Badge variant={active ? 'neutral' : 'accent'}>{item.count}</Badge> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        <form action={logout}>
          <button
            type="submit"
            className="text-body transition-fast hover:bg-text flex w-full cursor-pointer items-center gap-xs px-md py-xs text-left"
          >
            <Icon icon={LogOut} size="md" />
            Log out
          </button>
        </form>
      </div>
    </nav>
  )
}
