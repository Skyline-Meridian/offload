import { Suspense } from 'react'

import { DashboardMenu } from '@/components/dashboard/dashboard-menu'
import { buildMenu } from '@/lib/dashboard-menu'
import { getPendingCounts } from '@/server/dal/staff-verification'
import { getViewer } from '@/server/dal/viewer'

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
  return (
    <DashboardMenu
      sections={buildMenu({ role: viewer.role, isStaff: viewer.isStaff, permissions: viewer.permissions }, counts)}
    />
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <>
      <Suspense fallback={null}>
        <Menu />
      </Suspense>
      {children}
    </>
  )
}
