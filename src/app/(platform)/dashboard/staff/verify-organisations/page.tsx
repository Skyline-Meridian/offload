import type { Metadata } from 'next'

import { QueueView } from '@/components/dashboard/queue-view'
import { pageNumber } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import {
  getPendingCounts,
  listVerificationQueue,
  organisationTabs,
  type OrganisationTab,
  type QueueSort,
} from '@/server/dal/staff-verification'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Verify organisations' }

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? '') : (v ?? ''))

export default async function VerifyOrganisationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('verification.review')
  const params = await searchParams
  const tab = (Object.keys(organisationTabs) as OrganisationTab[]).find((t) => t === first(params.tab)) ?? 'clubs'
  const sort = (['oldest', 'newest', 'name'] as const).find((s) => s === first(params.sort)) ?? 'oldest'
  const q = first(params.q).slice(0, 100)
  const [counts, list] = await Promise.all([
    getPendingCounts(),
    listVerificationQueue({
      subject: 'ORGANISATION',
      organisationType: organisationTabs[tab].type,
      q,
      sort: sort as QueueSort,
      page: pageNumber(first(params.page)),
    }),
  ])
  return (
    <QueueView
      title="Verify organisations"
      basePath={routes.staff.verifyOrganisations}
      tabs={(Object.keys(organisationTabs) as OrganisationTab[]).map((key) => ({
        key,
        label: organisationTabs[key].label,
        count: counts.organisations[key],
      }))}
      activeTab={tab}
      q={q}
      sort={sort}
      list={list}
    />
  )
}
