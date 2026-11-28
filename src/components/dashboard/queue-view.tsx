import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { TabNav } from '@/components/dashboard/tab-nav'
import { VerificationTable } from '@/components/dashboard/verification-table'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { Select } from '@/components/ui/select'
import { TextField } from '@/components/ui/input'
import type { Paged } from '@/lib/pagination'
import type { QueueRow } from '@/lib/view-models/staff'

type Props = {
  title: string
  basePath: string
  tabs: { key: string; label: string; count: number }[]
  activeTab: string
  q: string
  sort: string
  list: Paged<QueueRow>
}

/** A verification list: tabs, search and sort, the table with bulk approve, and paging (ADM-6.1). */
export function QueueView({ title, basePath, tabs, activeTab, q, sort, list }: Props): React.JSX.Element {
  const label = tabs.find((t) => t.key === activeTab)?.label ?? title
  return (
    <main>
      <PageHeader title={title} eyebrow="Staff" />
      <Container className="flex flex-col gap-md py-xl">
        <TabNav label={title} basePath={basePath} tabs={tabs} active={activeTab} />
        <FilterForm basePath={basePath} keep={{ tab: activeTab }}>
          <TextField name="q" label="Search by name or email" defaultValue={q} />
          <Select
            name="sort"
            label="Sort"
            defaultValue={sort}
            options={[
              { value: 'oldest', label: 'Oldest first' },
              { value: 'newest', label: 'Newest first' },
              { value: 'name', label: 'Name' },
            ]}
          />
        </FilterForm>
        {list.rows.length === 0 ? (
          <EmptyState title="Nothing to review" />
        ) : (
          <VerificationTable rows={list.rows} caption={`${label} waiting for review`} />
        )}
        <Pager
          basePath={basePath}
          params={{ tab: activeTab, q, sort: sort === 'oldest' ? undefined : sort }}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
