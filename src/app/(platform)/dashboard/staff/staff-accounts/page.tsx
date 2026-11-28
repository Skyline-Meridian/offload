import type { Metadata } from 'next'
import Link from 'next/link'

import { changeStaffRoleAction, inviteStaffAction, removeFromStaffAction, resendInviteAction } from '@/actions/staff'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { routes } from '@/lib/routes'
import { listStaffAccounts } from '@/server/dal/staff-accounts'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Staff accounts' }

const roleOptions = [
  { value: 'OFFLOAD_ADMIN', label: 'Offload Admin' },
  { value: 'ADMINISTRATOR', label: 'Administrator' },
]

/** Administrators only: invitations, role changes and removal. The last Administrator cannot be removed (ADM-4.3). */
export default async function StaffAccountsPage(): Promise<React.JSX.Element> {
  await requirePermission('staff.manage')
  const staff = await listStaffAccounts()
  return (
    <main>
      <PageHeader title="Staff accounts" eyebrow="Administrators">
        To make an existing player or manager staff, open them from the{' '}
        <Link href={routes.staff.users} className="text-link">
          users list
        </Link>
        .
      </PageHeader>
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <Card as="section">
          <h2 className="text-h4">Invite a staff member</h2>
          <ActionForm action={inviteStaffAction} submitLabel="Send invitation">
            <FormTextField name="firstName" label="First name" isRequired />
            <FormTextField name="lastName" label="Last name" isRequired />
            <FormTextField name="email" label="Email" type="email" isRequired />
            <FormSelect name="role" label="Role" options={roleOptions} />
          </ActionForm>
          <p className="text-hint">The invitation link works for 7 days.</p>
        </Card>

        <ul className="flex flex-col gap-md">
          {staff.map((member) => (
            <li key={member.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-sm">
                  <Link href={routes.staff.user(member.id)} className="text-h5">
                    {member.name}
                  </Link>
                  <Badge variant={member.role === 'ADMINISTRATOR' ? 'accent' : 'neutral'}>
                    {member.role === 'ADMINISTRATOR' ? 'Administrator' : 'Offload Admin'}
                  </Badge>
                  {member.isInvited ? <Badge variant="warning">invited</Badge> : null}
                  {member.status !== 'ACTIVE' ? <Badge variant="warning">{member.status.toLowerCase()}</Badge> : null}
                </div>
                <p className="text-body">{member.email}</p>
                {member.status === 'ACTIVE' ? (
                  <>
                    {member.isInvited ? (
                      <ActionForm
                        action={resendInviteAction}
                        submitLabel="Send the invitation again"
                        variant="ghost"
                        size="sm"
                        hidden={{ userId: member.id }}
                      />
                    ) : null}
                    <ActionForm
                      action={changeStaffRoleAction}
                      submitLabel="Change role"
                      variant="ghost"
                      size="sm"
                      hidden={{ userId: member.id }}
                    >
                      <FormSelect name="role" label="Role" defaultValue={member.role} options={roleOptions} />
                    </ActionForm>
                    <ActionForm
                      action={removeFromStaffAction}
                      submitLabel={member.previousRole ? 'Return to previous role' : 'Remove from staff'}
                      variant="ghost"
                      size="sm"
                      hidden={{ userId: member.id }}
                      confirm={
                        member.previousRole
                          ? 'Return this person to their earlier role?'
                          : 'Remove this staff member? The account is suspended.'
                      }
                    />
                  </>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </main>
  )
}
