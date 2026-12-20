import type { Metadata } from 'next'

import { removeNewsletterGuestAction } from '@/actions/staff'
import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { RowActionButton } from '@/components/dashboard/row-action-button'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import { newsletterGuestFiltersToParams, parseNewsletterGuestFilters } from '@/lib/validation/staff-filters'
import { listNewsletterGuests } from '@/server/dal/staff-newsletter-guests'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Newsletter guests' }

const statusLabels = {
  SUBSCRIBED: 'Subscribed',
  UNSUBSCRIBED: 'Unsubscribed',
  PENDING: 'Waiting for confirmation',
} as const

/**
 * People who signed up for the newsletter in the footer and have no account. When one of them registers, the row is
 * removed and they appear in the users list instead. The explanation sits in the page header.
 */
export default async function NewsletterGuestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('users.view')
  const canRemove = viewer.permissions.has('users.delete')
  const filters = parseNewsletterGuestFilters(await searchParams)
  const list = await listNewsletterGuests(filters)
  const params = newsletterGuestFiltersToParams(filters)
  return (
    <main>
      <PageHeader title="Newsletter guests" eyebrow="Staff">
        People who signed up for newsletter but have no account. They move to the users list when they register.
      </PageHeader>
      <Container className="flex flex-col gap-md py-xl">
        <FilterForm basePath={routes.staff.newsletterGuests}>
          <TextField name="q" label="Search by name or email" defaultValue={filters.q ?? ''} />
          <Select
            name="status"
            label="Status"
            placeholder="Subscribed and unsubscribed"
            defaultValue={filters.status ?? ''}
            options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
          />
        </FilterForm>
        <StaffTable
          caption="Newsletter guests"
          head={['Email', 'Name', 'Status', 'Kit tag', 'Date', ...(canRemove ? [''] : [])]}
          empty="No newsletter guests found"
        >
          {list.rows.map((g) => (
            <Row key={g.id}>
              <Cell>{g.email}</Cell>
              <Cell>{g.name}</Cell>
              <Cell>
                {g.status === 'SUBSCRIBED' ? (
                  statusLabels.SUBSCRIBED
                ) : (
                  <Badge variant="warning">{statusLabels[g.status]}</Badge>
                )}
              </Cell>
              <Cell>{g.status === 'SUBSCRIBED' ? (g.kitTag ?? 'Not in Kit yet') : ''}</Cell>
              <Cell>{formatDate(g.at)}</Cell>
              {canRemove ? (
                <Cell>
                  <RowActionButton
                    action={removeNewsletterGuestAction}
                    icon="remove"
                    label={`Remove ${g.email}`}
                    hidden={{ guestId: g.id }}
                    confirm="Remove this person from the newsletter? They are hidden here and unsubscribed in Kit."
                  />
                </Cell>
              ) : null}
            </Row>
          ))}
        </StaffTable>
        <Pager
          basePath={routes.staff.newsletterGuests}
          params={params}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
