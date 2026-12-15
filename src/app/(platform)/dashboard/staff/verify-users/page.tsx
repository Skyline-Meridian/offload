import type { Metadata } from 'next'

import { QueueView } from '@/components/dashboard/queue-view'
import { pageNumber } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import {
  getPendingCounts,
  listVerificationQueue,
  userTabs,
  type QueueSort,
  type UserTab,
} from '@/server/dal/staff-verification'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Verify users' }

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? '') : (v ?? ''))

export default async function VerifyUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('verification.review')
  const params = await searchParams
  const tab = (Object.keys(userTabs) as UserTab[]).find((t) => t === first(params.tab)) ?? 'players'
  const sort = (['oldest', 'newest', 'name'] as const).find((s) => s === first(params.sort)) ?? 'oldest'
  const q = first(params.q).slice(0, 100)
  const [counts, list] = await Promise.all([
    getPendingCounts(),
    listVerificationQueue({
      subject: userTabs[tab].subject,
      organisationType: userTabs[tab].type,
      q,
      sort: sort as QueueSort,
      page: pageNumber(first(params.page)),
    }),
  ])
  return (
    <QueueView
      title="Verify users"
      basePath={routes.staff.verifyUsers}
      tabs={(Object.keys(userTabs) as UserTab[]).map((key) => ({
        key,
        label: userTabs[key].label,
        count: counts.users[key],
      }))}
      activeTab={tab}
      q={q}
      sort={sort}
      list={list}
    />
  )
}
