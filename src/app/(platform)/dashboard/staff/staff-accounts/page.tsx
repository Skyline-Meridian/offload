import { Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import {
  deleteStaffAction,
  inviteStaffAction,
  reactivateUserAction,
  removeFromStaffAction,
  resendInviteAction,
  updateStaffAction,
} from '@/actions/staff'
import { ConfirmActionDialog } from '@/components/dashboard/confirm-action-dialog'
import { Pager } from '@/components/dashboard/pager'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { RowActionButton } from '@/components/dashboard/row-action-button'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { pageNumber, pageOfList } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import { listStaffAccounts } from '@/server/dal/staff-accounts'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Staff accounts' }

const roleOptions = [
  { value: 'OFFLOAD_ADMIN', label: 'Offload Admin' },
  { value: 'ADMINISTRATOR', label: 'Administrator' },
]

/**
 * Administrators only: one form to invite or edit, and the table of staff below it. The last Administrator cannot be
 * removed (ADM-4.3). Choosing the pencil of a row opens that person in the form through `?edit=<id>`.
 */
export default async function StaffAccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('staff.manage')
  const { edit, page: pageParam } = await searchParams
  const staff = await listStaffAccounts()
  const editing = typeof edit === 'string' ? staff.find((member) => member.id === edit) : undefined
  const list = pageOfList(staff, pageNumber(typeof pageParam === 'string' ? pageParam : undefined))
  return (
    <main>
      <PageHeader title="Staff accounts" eyebrow="Administrators">
        To make an existing player or manager staff, open them from the{' '}
        <Link href={routes.staff.users} className="text-link">
          users list
        </Link>
        .
      </PageHeader>
      <Container className="flex flex-col gap-lg py-xl">
        <Card as="section">
          <h2 className="text-h4">{editing ? `Edit ${editing.name}` : 'Invite a staff member'}</h2>
          <ActionForm
            key={editing?.id ?? 'invite'}
            action={editing ? updateStaffAction : inviteStaffAction}
            submitLabel={editing ? 'Save changes' : 'Send invitation'}
            guard={editing ? 'changed' : 'valid'}
            layout="inline"
            hidden={editing ? { userId: editing.id } : undefined}
          >
            <FormTextField
              name="firstName"
              label="First name"
              defaultValue={editing?.firstName ?? ''}
              isRequired
              className="min-w-4xl flex-1"
            />
            <FormTextField
              name="lastName"
              label="Last name"
              defaultValue={editing?.lastName ?? ''}
              isRequired
              className="min-w-4xl flex-1"
            />
            <FormTextField
              name="email"
              label="Email"
              type="email"
              defaultValue={editing?.email ?? ''}
              isReadOnly={Boolean(editing)}
              isRequired
              className="min-w-4xl flex-1"
            />
            <FormSelect
              name="role"
              label="Role"
              defaultValue={editing?.role ?? 'OFFLOAD_ADMIN'}
              options={roleOptions}
              className="min-w-4xl flex-1"
            />
          </ActionForm>
          {editing ? (
            <Link href={routes.staff.staffAccounts} className="text-link self-start">
              Cancel
            </Link>
          ) : (
            <p className="text-hint">The invitation link works for 7 days.</p>
          )}
        </Card>

        <StaffTable
          caption="Staff accounts"
          head={['Name', 'Email', 'Role', 'Status', 'Actions']}
          empty="No staff accounts yet"
        >
          {list.rows.map((member) => (
            <Row key={member.id}>
              <Cell>
                <Link href={routes.staff.user(member.id)} className="text-link">
                  {member.name}
                </Link>
              </Cell>
              <Cell>{member.email}</Cell>
              <Cell>
                <Badge variant={member.role === 'ADMINISTRATOR' ? 'accent' : 'neutral'}>
                  {member.role === 'ADMINISTRATOR' ? 'Administrator' : 'Offload Admin'}
                </Badge>
              </Cell>
              <Cell>
                {member.status !== 'ACTIVE' ? (
                  <Badge variant="warning">{member.status.toLowerCase()}</Badge>
                ) : member.isInvited ? (
                  <Badge variant="warning">Invited</Badge>
                ) : (
                  <Badge variant="success">Active</Badge>
                )}
              </Cell>
              <Cell>
                <div className="flex items-start gap-2xs">
                  <Link
                    href={`${routes.staff.staffAccounts}?edit=${member.id}`}
                    aria-label={`Edit ${member.name}`}
                    title={`Edit ${member.name}`}
                    className="text-heading hover:text-accent transition-fast p-2xs"
                  >
                    <Icon icon={Pencil} size="md" />
                  </Link>
                  {member.status === 'ACTIVE' && member.isInvited ? (
                    <RowActionButton
                      action={resendInviteAction}
                      icon="resend"
                      label={`Send the invitation to ${member.name} again`}
                      hidden={{ userId: member.id }}
                    />
                  ) : null}
                  {member.status === 'ACTIVE' ? (
                    <ConfirmActionDialog
                      action={removeFromStaffAction}
                      hidden={{ userId: member.id }}
                      icon="close"
                      verify={{ value: member.email, fieldName: 'confirmEmail' }}
                      triggerLabel={
                        member.previousRole
                          ? `Return ${member.name} to their previous role`
                          : `Suspend ${member.name} from staff`
                      }
                      title={member.previousRole ? 'Return to previous role' : 'Suspend this staff member'}
                      description={
                        member.previousRole
                          ? `${member.name} stops being staff and goes back to their earlier role.`
                          : `${member.name} is signed out and cannot sign in until the account is reactivated.`
                      }
                      confirmLabel={member.previousRole ? 'Return to previous role' : 'Suspend'}
                    />
                  ) : null}
                  {member.status === 'SUSPENDED' ? (
                    <RowActionButton
                      action={reactivateUserAction}
                      icon="reactivate"
                      label={`Reactivate ${member.name}`}
                      hidden={{ userId: member.id }}
                    />
                  ) : null}
                  {member.id !== viewer.user.id ? (
                    <ConfirmActionDialog
                      action={deleteStaffAction}
                      hidden={{ userId: member.id }}
                      icon="delete"
                      verify={{ value: member.email, fieldName: 'confirmEmail' }}
                      triggerLabel={`Delete ${member.name}`}
                      title="Delete this staff account"
                      description={`${member.name} is signed out and the account is deleted for good: the name, email and password are removed. Records that refer to them, such as history entries, stay without their name. This cannot be undone. To keep the account but stop it signing in, suspend it instead.`}
                      confirmLabel="Delete account"
                    />
                  ) : null}
                </div>
              </Cell>
            </Row>
          ))}
        </StaffTable>
        <Pager
          basePath={routes.staff.staffAccounts}
          params={{ edit: editing?.id }}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
