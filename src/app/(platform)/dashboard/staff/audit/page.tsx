import type { Metadata } from 'next'

import { AuditTable } from '@/components/dashboard/audit-table'
import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { TextField } from '@/components/ui/input'
import { routes } from '@/lib/routes'
import { parseAuditFilters } from '@/lib/validation/staff-filters'
import { searchAudit } from '@/server/dal/staff-audit'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Audit log' }

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('audit.view')
  const filters = parseAuditFilters(await searchParams)
  const list = await searchAudit(filters)
  const { page, ...rest } = filters
  void page
  const params: Record<string, string | undefined> = { ...rest }
  return (
    <main>
      <PageHeader title="Audit log" eyebrow="Staff">
        Who did what, and when. Message text, passwords and document contents are never recorded.
      </PageHeader>
      <Container className="flex flex-col gap-md py-xl">
        <FilterForm basePath={routes.staff.audit}>
          <TextField name="userId" label="User id" defaultValue={filters.userId ?? ''} />
          <TextField name="organisationId" label="Organisation id" defaultValue={filters.organisationId ?? ''} />
          <TextField
            name="action"
            label="Event type starts with"
            defaultValue={filters.action ?? ''}
            hint="For example verification. or billing."
          />
          <TextField name="from" label="From" type="date" defaultValue={filters.from ?? ''} />
          <TextField name="to" label="To" type="date" defaultValue={filters.to ?? ''} />
        </FilterForm>
        {list.rows.length === 0 ? (
          <EmptyState title="No events found" />
        ) : (
          <AuditTable rows={list.rows} caption="Audit events" />
        )}
        <Pager
          basePath={routes.staff.audit}
          params={params}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
