import { Suspense } from 'react'

import { DashboardMenu } from '@/components/dashboard/dashboard-menu'
import { buildMenu } from '@/lib/dashboard-menu'
import { getPendingCounts } from '@/server/dal/staff-verification'
import { getViewer, type Viewer } from '@/server/dal/viewer'

const roleLabels = {
  PLAYER: 'Player',
  MANAGER: 'Manager',
  OFFLOAD_ADMIN: 'Offload admin',
  ADMINISTRATOR: 'Administrator',
} as const

function roleLabel(viewer: Viewer): string {
  const base = roleLabels[viewer.role]
  return viewer.role === 'MANAGER' && viewer.organisation ? `${base}, ${viewer.organisation.name}` : base
}

/** One menu for every role, built from the viewer. Staff also get the waiting counts (ADM-1.1, ADM-4.10). */
async function Menu(): Promise<React.JSX.Element | null> {
  const viewer = await getViewer()
  if (!viewer) return null
  let counts: Parameters<typeof buildMenu>[1]
  if (viewer.permissions.has('verification.review')) {
    const pending = await getPendingCounts()
    counts = {
      users: Object.values(pending.users).reduce((a, b) => a + b, 0),
      organisations: Object.values(pending.organisations).reduce((a, b) => a + b, 0),
      changes: pending.changes,
    }
  }
  const name = [viewer.user.firstName, viewer.user.lastName].filter(Boolean).join(' ') || viewer.user.email
  return (
    <DashboardMenu
      sections={buildMenu(
        {
          role: viewer.role,
          organisationType: viewer.organisation?.type ?? null,
          isStaff: viewer.isStaff,
          permissions: viewer.permissions,
        },
        counts,
      )}
      user={{ name, roleLabel: roleLabel(viewer), pictureFileId: viewer.user.profilePictureId }}
    />
  )
}

/** A sidebar next to the page on large screens, above it on small ones. */
export default function DashboardLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="lg:flex lg:items-stretch">
      <Suspense fallback={<div className="bg-heading hidden lg:block lg:w-sidebar lg:shrink-0" aria-hidden="true" />}>
        <Menu />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
