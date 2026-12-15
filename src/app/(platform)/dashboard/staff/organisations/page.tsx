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
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { countryName } from '@/lib/countries'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import { parseOrganisationFilters } from '@/lib/validation/staff-filters'
import { getOrganisationReferenceData } from '@/server/dal/organisations'
import { listStaffOrganisations } from '@/server/dal/staff-organisations'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Organisations' }

const statusLabels = {
  DRAFT: 'Draft',
  PENDING: 'Waiting for review',
  PUBLISHED: 'Published',
  REJECTED: 'Not approved',
  UNPUBLISHED: 'Unpublished',
  BANNED: 'Banned',
} as const
const subscriptionLabels = {
  NONE: 'No subscription',
  TRIALING: 'Trial',
  ACTIVE: 'Active',
  PAST_DUE: 'Payment failed',
  PAUSED: 'Paused',
  ENDED: 'Ended',
} as const

export default async function StaffOrganisationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('organisations.view')
  const filters = parseOrganisationFilters(await searchParams)
  const [list, reference] = await Promise.all([listStaffOrganisations(filters), getOrganisationReferenceData()])
  const { page, ...rest } = filters
  void page
  const params: Record<string, string | undefined> = { ...rest }
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))
  return (
    <main>
      <PageHeader title="Organisations" eyebrow="Staff" />
      <Container className="flex flex-col gap-md py-xl">
        <FilterForm basePath={routes.staff.organisations}>
          <TextField name="q" label="Search by name" defaultValue={filters.q ?? ''} />
          <Select
            name="type"
            label="Type"
            placeholder="Any"
            defaultValue={filters.type ?? ''}
            options={options(ORG_TYPE_LABELS)}
          />
          <Select
            name="status"
            label="Status"
            placeholder="Any"
            defaultValue={filters.status ?? ''}
            options={options(statusLabels)}
          />
          <Select
            name="country"
            label="Country"
            placeholder="Any"
            defaultValue={filters.country ?? ''}
            options={reference.countries.map((c) => ({ value: c.code, label: c.name }))}
          />
          <Select
            name="subscription"
            label="Subscription"
            placeholder="Any"
            defaultValue={filters.subscription ?? ''}
            options={options(subscriptionLabels)}
          />
        </FilterForm>
        {list.rows.length === 0 ? (
          <EmptyState title="No organisations found" />
        ) : (
          <StaffTable caption="Organisations" head={['Name', 'Type', 'Status', 'Country', 'Subscription', 'Added']}>
            {list.rows.map((o) => (
              <Row key={o.id}>
                <Cell>
                  <Link href={routes.staff.organisation(o.id)} className="text-link">
                    {o.name}
                  </Link>
                </Cell>
                <Cell>{ORG_TYPE_LABELS[o.type as OrgTypeKey]}</Cell>
                <Cell>
                  {o.status === 'PUBLISHED' ? (
                    statusLabels.PUBLISHED
                  ) : (
                    <Badge variant="warning">{statusLabels[o.status]}</Badge>
                  )}
                </Cell>
                <Cell>{countryName(o.country)}</Cell>
                <Cell>
                  {o.subscriptionStatus
                    ? subscriptionLabels[o.subscriptionStatus as keyof typeof subscriptionLabels]
                    : subscriptionLabels.NONE}
                </Cell>
                <Cell>{formatDate(o.createdAt)}</Cell>
              </Row>
            ))}
          </StaffTable>
        )}
        <Pager
          basePath={routes.staff.organisations}
          params={params}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
