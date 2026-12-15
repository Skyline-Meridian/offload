import type { Metadata } from 'next'
import Link from 'next/link'

import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { formatDate } from '@/lib/format/date'
import { formatMoney } from '@/lib/format/money'
import { pageNumber } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import { ORG_TYPE_LABELS } from '@/lib/constants'
import { listPlanOptions, listStaffSubscriptions, type SubscriptionFilters } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Subscriptions' }

const statusLabels = {
  TRIALING: 'Trial',
  ACTIVE: 'Active',
  PAST_DUE: 'Payment failed',
  PAUSED: 'Paused',
  ENDED: 'Ended',
} as const
const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v) || undefined
const isoDate = (v: string | undefined): string | undefined => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)

export default async function SubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('billing.view')
  const params = await searchParams
  const status = Object.keys(statusLabels).find((s) => s === first(params.status)) as SubscriptionFilters['status']
  const type = Object.keys(ORG_TYPE_LABELS).find((t) => t === first(params.type)) as SubscriptionFilters['type']
  const planId =
    first(params.planId) && /^[0-9a-f-]{36}$/i.test(first(params.planId)!) ? first(params.planId) : undefined
  const filters: SubscriptionFilters = {
    status,
    type,
    planId,
    startFrom: isoDate(first(params.startFrom)),
    startTo: isoDate(first(params.startTo)),
    endFrom: isoDate(first(params.endFrom)),
    endTo: isoDate(first(params.endTo)),
    page: pageNumber(first(params.page)),
  }
  const [list, plans] = await Promise.all([listStaffSubscriptions(filters), listPlanOptions()])
  const { page, ...rest } = filters
  void page
  const keep: Record<string, string | undefined> = { ...rest }
  return (
    <main>
      <PageHeader title="Subscriptions" eyebrow="Staff" />
      <Container className="flex flex-col gap-md py-xl">
        <FilterForm basePath={routes.staff.billing}>
          <Select
            name="status"
            label="Status"
            placeholder="Any"
            defaultValue={status ?? ''}
            options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            name="planId"
            label="Plan"
            placeholder="Any"
            defaultValue={planId ?? ''}
            options={plans.map((p) => ({ value: p.id, label: p.name }))}
          />
          <Select
            name="type"
            label="Organisation type"
            placeholder="Any"
            defaultValue={type ?? ''}
            options={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
          />
          <TextField name="startFrom" label="Started from" type="date" defaultValue={filters.startFrom ?? ''} />
          <TextField name="startTo" label="Started to" type="date" defaultValue={filters.startTo ?? ''} />
          <TextField name="endFrom" label="Next payment or end from" type="date" defaultValue={filters.endFrom ?? ''} />
          <TextField name="endTo" label="Next payment or end to" type="date" defaultValue={filters.endTo ?? ''} />
        </FilterForm>
        {list.rows.length === 0 ? (
          <EmptyState title="No subscriptions found" />
        ) : (
          <StaffTable
            caption="Subscriptions"
            head={['Organisation', 'Plan', 'Status', 'Price', 'Started', 'Next payment or end', '']}
          >
            {list.rows.map((s) => (
              <Row key={s.id}>
                <Cell>
                  <Link href={routes.staff.organisation(s.organisationId)} className="text-link">
                    {s.organisationName}
                  </Link>
                </Cell>
                <Cell>
                  {s.planName} {s.kind === 'TRIAL' ? <Badge>Free trial</Badge> : null}
                </Cell>
                <Cell>
                  {statusLabels[s.status]}{' '}
                  {s.isCancelledAtPeriodEnd ? <Badge variant="warning">ends at period end</Badge> : null}
                </Cell>
                <Cell>{s.pricePence === null ? 'Free' : formatMoney(s.pricePence)}</Cell>
                <Cell>{formatDate(s.startedAt)}</Cell>
                <Cell>{s.currentPeriodEnd ? formatDate(s.currentPeriodEnd) : ''}</Cell>
                <Cell>
                  <Link href={routes.staff.subscription(s.id)} className="text-link">
                    Open
                  </Link>
                </Cell>
              </Row>
            ))}
          </StaffTable>
        )}
        <Pager
          basePath={routes.staff.billing}
          params={keep}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
