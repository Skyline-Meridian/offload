import type { Metadata } from 'next'
import Link from 'next/link'

import { exportUsersAction } from '@/actions/staff'
import { FilterForm } from '@/components/dashboard/filter-form'
import { Pager } from '@/components/dashboard/pager'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { ActionForm } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import { parseUserFilters, userFiltersToParams } from '@/lib/validation/staff-filters'
import { getOrganisationReferenceData } from '@/server/dal/organisations'
import { listStaffUsers } from '@/server/dal/staff-users'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Users' }

const roleLabels = {
  PLAYER: 'Player',
  MANAGER: 'Manager',
  OFFLOAD_ADMIN: 'Offload Admin',
  ADMINISTRATOR: 'Administrator',
} as const
const statusLabels = { ACTIVE: 'Active', SUSPENDED: 'Suspended', DELETED: 'Deleted' } as const
const verificationLabels = {
  NONE: 'Not sent',
  AWAITING_REVIEW: 'Waiting for review',
  VERIFIED: 'Verified',
  REJECTED: 'Not approved',
  REVOKED: 'Withdrawn',
} as const

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('users.view')
  const filters = parseUserFilters(await searchParams)
  const [list, reference] = await Promise.all([listStaffUsers(filters), getOrganisationReferenceData()])
  const params = userFiltersToParams(filters)
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))
  return (
    <main>
      <PageHeader title="Users" eyebrow="Staff" />
      <Container className="flex flex-col gap-md py-xl">
        <FilterForm basePath={routes.staff.users}>
          <TextField name="q" label="Search by name or email" defaultValue={filters.q ?? ''} />
          <Select
            name="role"
            label="Role"
            placeholder="Any"
            defaultValue={filters.role ?? ''}
            options={options(roleLabels)}
          />
          <Select
            name="organisationType"
            label="Organisation type"
            placeholder="Any"
            defaultValue={filters.organisationType ?? ''}
            options={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
          />
          <Select
            name="verification"
            label="Verification"
            placeholder="Any"
            defaultValue={filters.verification ?? ''}
            options={options(verificationLabels)}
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
            label="Nationality"
            placeholder="Any"
            defaultValue={filters.country ?? ''}
            options={reference.countries.map((c) => ({ value: c.code, label: c.name }))}
          />
          <TextField name="from" label="Joined from" type="date" defaultValue={filters.from ?? ''} />
          <TextField name="to" label="Joined to" type="date" defaultValue={filters.to ?? ''} />
        </FilterForm>
        {viewer.permissions.has('users.export') ? (
          <ActionForm
            action={exportUsersAction}
            submitLabel="Export these users (CSV)"
            variant="ghost"
            size="sm"
            hidden={params}
          />
        ) : null}
        {list.rows.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <StaffTable
            caption="Users"
            head={['Name', 'Email', 'Role', 'Organisation', 'Verification', 'Status', 'Joined']}
          >
            {list.rows.map((u) => (
              <Row key={u.id}>
                <Cell>
                  <Link href={routes.staff.user(u.id)} className="text-link">
                    {u.name}
                  </Link>
                </Cell>
                <Cell>{u.email}</Cell>
                <Cell>{roleLabels[u.role]}</Cell>
                <Cell>
                  {u.organisationName
                    ? `${u.organisationName} (${ORG_TYPE_LABELS[u.organisationType as OrgTypeKey]})`
                    : ''}
                </Cell>
                <Cell>{verificationLabels[u.documentStatus]}</Cell>
                <Cell>
                  {u.status === 'ACTIVE' ? (
                    statusLabels.ACTIVE
                  ) : (
                    <Badge variant="warning">{statusLabels[u.status]}</Badge>
                  )}
                </Cell>
                <Cell>{formatDate(u.createdAt)}</Cell>
              </Row>
            ))}
          </StaffTable>
        )}
        <Pager
          basePath={routes.staff.users}
          params={params}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
