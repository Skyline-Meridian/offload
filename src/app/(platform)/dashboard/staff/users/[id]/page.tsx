import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  deleteUserAction,
  promoteToStaffAction,
  reactivateUserAction,
  revokeUserAction,
  sendResetLinkAction,
  suspendUserAction,
  updateUserAction,
} from '@/actions/staff'
import { AuditTable } from '@/components/dashboard/audit-table'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { formatDate, toDateInputValue } from '@/lib/format/date'
import type { Permission } from '@/lib/permissions'
import { routes } from '@/lib/routes'
import { getOrganisationReferenceData } from '@/server/dal/organisations'
import { timelineFor } from '@/server/dal/staff-audit'
import { getStaffUser } from '@/server/dal/staff-users'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'User' }

const roleLabels = {
  PLAYER: 'Player',
  MANAGER: 'Manager',
  OFFLOAD_ADMIN: 'Offload Admin',
  ADMINISTRATOR: 'Administrator',
} as const

function Detail({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col">
      <dt className="text-hint">{label}</dt>
      <dd className="text-body">{children || 'Not given'}</dd>
    </div>
  )
}

export default async function StaffUserPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('users.view')
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const user = await getStaffUser(id)
  if (!user) notFound()
  const [reference, timeline] = await Promise.all([getOrganisationReferenceData(), timelineFor('user', id)])
  const can = (p: Permission): boolean => viewer.permissions.has(p)
  const deleted = user.status === 'DELETED'
  const isStaffUser = user.role === 'OFFLOAD_ADMIN' || user.role === 'ADMINISTRATOR'
  const verified = user.documentStatus === 'VERIFIED' && (user.role === 'PLAYER' || user.role === 'MANAGER')

  return (
    <main>
      <PageHeader title={user.name} eyebrow={roleLabels[user.role]}>
        <Link href={routes.staff.users} className="text-link">
          Back to users
        </Link>
      </PageHeader>
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <Card as="section">
            <div className="flex flex-wrap items-center gap-sm">
              <h2 className="text-h4">Details</h2>
              {user.status !== 'ACTIVE' ? <Badge variant="warning">{user.status.toLowerCase()}</Badge> : null}
            </div>
            <dl className="grid gap-sm md:grid-cols-2">
              <Detail label="Email">
                {user.email}{' '}
                {user.isEmailVerified ? (
                  <Badge variant="success">verified</Badge>
                ) : (
                  <Badge variant="warning">not verified</Badge>
                )}
              </Detail>
              <Detail label="Verification">{user.documentStatus.toLowerCase().replace('_', ' ')}</Detail>
              <Detail label="Joined">{formatDate(user.legacyRegisteredAt ?? user.createdAt)}</Detail>
              <Detail label="Newsletter">{user.isNewsletterOptedIn ? 'Subscribed' : 'Not subscribed'}</Detail>
              {user.playerProfile ? (
                <Detail label="In the players directory">{user.playerProfile.listedAt ? 'Yes' : 'No'}</Detail>
              ) : null}
              {user.playerProfile ? (
                <Detail label="Applications">{user.playerProfile._count.applications}</Detail>
              ) : null}
              <Detail label="Messages sent">{user._count.messagesSent}</Detail>
              <Detail label="Conversations">{user._count.parties}</Detail>
            </dl>
            <p className="text-hint">Staff see message counts only, never what was written.</p>
          </Card>

          {user.memberships.length > 0 ? (
            <Card as="section">
              <h2 className="text-h4">Organisation</h2>
              <ul className="flex flex-col gap-2xs">
                {user.memberships.map((m) => (
                  <li key={m.id} className="text-body">
                    <Link href={routes.staff.organisation(m.organisation.id)} className="text-link">
                      {m.organisation.name}
                    </Link>{' '}
                    ({ORG_TYPE_LABELS[m.organisation.type as OrgTypeKey]}): {m.status.toLowerCase()}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card as="section">
            <h2 className="text-h4">Verification history</h2>
            {user.verifications.length === 0 ? (
              <p className="text-body">None.</p>
            ) : (
              <StaffTable caption="Verification history" head={['Sent', 'Decided', 'Status', 'Reason', '']}>
                {user.verifications.map((v) => (
                  <Row key={v.id}>
                    <Cell>{formatDate(v.submittedAt)}</Cell>
                    <Cell>{v.decidedAt ? formatDate(v.decidedAt) : ''}</Cell>
                    <Cell>{v.status.toLowerCase()}</Cell>
                    <Cell>{v.reason ?? ''}</Cell>
                    <Cell>
                      <Link href={routes.staff.review(v.id)} className="text-link">
                        Open
                      </Link>
                    </Cell>
                  </Row>
                ))}
              </StaffTable>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-md">
          {deleted ? (
            <Alert variant="info">This account was deleted. Its data was removed.</Alert>
          ) : (
            <>
              {can('users.edit') ? (
                <Card as="section">
                  <h2 className="text-h4">Edit</h2>
                  <p className="text-hint">
                    Changes apply at once and are recorded. They never change the verification.
                  </p>
                  <ActionForm action={updateUserAction} submitLabel="Save" hidden={{ userId: user.id }}>
                    <FormTextField name="email" label="Email" type="email" defaultValue={user.email} isRequired />
                    <FormTextField name="firstName" label="First name" defaultValue={user.firstName ?? ''} isRequired />
                    <FormTextField name="lastName" label="Last name" defaultValue={user.lastName ?? ''} isRequired />
                    <FormTextField
                      name="dateOfBirth"
                      label="Date of birth"
                      type="date"
                      defaultValue={toDateInputValue(user.dateOfBirth)}
                      isRequired
                    />
                    <FormSelect
                      name="nationalities"
                      label="Nationalities"
                      multiple
                      defaultValue={user.nationalities}
                      options={reference.countries.map((c) => ({ value: c.code, label: c.name }))}
                      hint="Hold Ctrl (Cmd on a Mac) to choose more than one."
                    />
                    <FormTextField
                      name="personalPhone"
                      label="Phone"
                      type="tel"
                      defaultValue={user.personalPhone ?? ''}
                    />
                    <FormTextField name="bio" label="About" multiline defaultValue={user.bio ?? ''} />
                  </ActionForm>
                </Card>
              ) : null}

              <Card as="section">
                <h2 className="text-h4">Account</h2>
                {can('users.edit') ? (
                  <ActionForm
                    action={sendResetLinkAction}
                    submitLabel="Send a password reset link"
                    variant="ghost"
                    size="sm"
                    hidden={{ userId: user.id }}
                  />
                ) : null}
                {can('users.suspend') && user.status === 'ACTIVE' ? (
                  <ActionForm
                    action={suspendUserAction}
                    submitLabel="Suspend"
                    variant="ghost"
                    size="sm"
                    hidden={{ userId: user.id }}
                    confirm="Suspend this account?"
                  >
                    <FormTextField name="reason" label="Reason" multiline isRequired />
                  </ActionForm>
                ) : null}
                {can('users.suspend') && user.status === 'SUSPENDED' ? (
                  <ActionForm
                    action={reactivateUserAction}
                    submitLabel="Reactivate"
                    size="sm"
                    hidden={{ userId: user.id }}
                  />
                ) : null}
                {can('verification.review') && verified ? (
                  <ActionForm
                    action={revokeUserAction}
                    submitLabel="Withdraw verification"
                    variant="ghost"
                    size="sm"
                    hidden={{ userId: user.id }}
                    confirm="Withdraw this verification?"
                  >
                    <FormTextField name="reason" label="Reason" multiline isRequired />
                  </ActionForm>
                ) : null}
                {can('users.changeRole') && !isStaffUser && user.status === 'ACTIVE' ? (
                  <ActionForm
                    action={promoteToStaffAction}
                    submitLabel="Make staff"
                    variant="ghost"
                    size="sm"
                    hidden={{ userId: user.id }}
                    confirm="Make this person a staff member? They are signed out and removed from the directories."
                  >
                    <FormSelect
                      name="role"
                      label="Staff role"
                      options={[
                        { value: 'OFFLOAD_ADMIN', label: 'Offload Admin' },
                        { value: 'ADMINISTRATOR', label: 'Administrator' },
                      ]}
                    />
                  </ActionForm>
                ) : null}
                {isStaffUser && can('staff.manage') ? (
                  <Link href={routes.staff.staffAccounts} className="text-link">
                    Manage staff accounts
                  </Link>
                ) : null}
                {can('users.delete') ? (
                  <ActionForm
                    action={deleteUserAction}
                    submitLabel="Delete account"
                    variant="danger"
                    size="sm"
                    hidden={{ userId: user.id }}
                    confirm="Delete this account for good?"
                  >
                    <FormTextField name="confirmation" label="Type DELETE to confirm" autoComplete="off" isRequired />
                  </ActionForm>
                ) : null}
              </Card>
            </>
          )}
        </div>
      </Container>
      <Container className="flex flex-col gap-sm pb-xl">
        <h2 className="text-h4">History</h2>
        {timeline.length === 0 ? (
          <p className="text-body">Nothing recorded yet.</p>
        ) : (
          <AuditTable rows={timeline} caption="Events about this user" />
        )}
      </Container>
    </main>
  )
}
