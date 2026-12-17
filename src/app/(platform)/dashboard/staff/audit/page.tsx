import type { Metadata } from 'next'

import { AuditTable } from '@/components/dashboard/audit-table'
import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { routes } from '@/lib/routes'
import { parseAuditFilters } from '@/lib/validation/staff-filters'
import { listAuditActions, searchAudit } from '@/server/dal/staff-audit'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Audit log' }

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('audit.view')
  const filters = parseAuditFilters(await searchParams)
  const [list, actions] = await Promise.all([searchAudit(filters), listAuditActions()])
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
          <TextField name="from" label="From" type="date" defaultValue={filters.from ?? ''} />
          <TextField name="to" label="To" type="date" defaultValue={filters.to ?? ''} />
          <TextField name="user" label="User (name or email)" defaultValue={filters.user ?? ''} />
          <TextField name="organisation" label="Organisation (name)" defaultValue={filters.organisation ?? ''} />
          <Select
            name="action"
            label="Event"
            placeholder="Any"
            defaultValue={filters.action ?? ''}
            options={actions.map((action) => ({ value: action, label: action }))}
          />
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
