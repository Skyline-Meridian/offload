import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  deleteOrganisationAction,
  republishOrganisationAction,
  removeManagerAction,
  saveOrganisationAsStaff,
  unpublishOrganisationAction,
} from '@/actions/staff'
import { AuditTable } from '@/components/dashboard/audit-table'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { giveTrialAction } from '@/actions/staff-billing'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { DetailsSection } from '@/components/organisations/editor/details-section'
import { toOrganisationEditorData } from '@/components/organisations/editor/editor-data'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import { getOrganisationReferenceData, getOwnOrganisation } from '@/server/dal/organisations'
import { timelineFor } from '@/server/dal/staff-audit'
import { listPlanOptions } from '@/server/dal/staff-billing'
import { getStaffOrganisationFacts } from '@/server/dal/staff-organisations'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Organisation' }

export default async function StaffOrganisationPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('organisations.view')
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const organisation = await getOwnOrganisation(id)
  if (!organisation) notFound()
  const [facts, reference, timeline, planOptions] = await Promise.all([
    getStaffOrganisationFacts(id),
    getOrganisationReferenceData(),
    timelineFor('organisation', id),
    listPlanOptions(),
  ])
  const can = viewer.permissions
  const status = organisation.status

  return (
    <main>
      <PageHeader title={organisation.name} eyebrow={ORG_TYPE_LABELS[organisation.type as OrgTypeKey]}>
        <Link href={routes.staff.organisations} className="text-link">
          Back to organisations
        </Link>
      </PageHeader>
      <Container className="grid items-start gap-lg py-xl lg:grid-cols-3">
        <div className="flex flex-col gap-md lg:col-span-2">
          {can.has('organisations.edit') ? (
            <>
              <p className="text-hint">
                Staff changes are saved straight away, whatever the status of the organisation, and are written to the
                history below. Managers must wait for approval to change the name, country, registration number or
                document, but staff do not. The type of the organisation cannot be changed.
              </p>
              <DetailsSection
                data={toOrganisationEditorData(organisation, '')}
                reference={{
                  countries: reference.countries.map((c) => ({ value: c.code, label: c.name })),
                  industries: reference.industries.map((i) => ({ value: i.id, label: i.label })),
                  leagues: reference.leagues.map((l) => ({ value: l.id, label: l.name })),
                }}
                staff={{ action: saveOrganisationAsStaff }}
              />
            </>
          ) : null}
        </div>

        <div className="flex flex-col gap-md lg:col-span-1">
          <Card as="section">
            <div className="flex flex-wrap items-center gap-sm">
              <h2 className="text-h4">Status</h2>
              <Badge variant={status === 'PUBLISHED' ? 'success' : 'warning'}>{status.toLowerCase()}</Badge>
            </div>
            {organisation.statusReason ? <Alert variant="info">{organisation.statusReason}</Alert> : null}
            {status === 'PUBLISHED' ? (
              <Link href={routes.orgPage(organisation.type, organisation.slug)} className="text-link">
                View the public page
              </Link>
            ) : null}
            <p className="text-body">
              {facts.offers} offers, {facts.applications} applications.
            </p>
            {facts.subscription ? (
              <p className="text-body">
                Subscription: {facts.subscription.plan.name}, {facts.subscription.status.toLowerCase()}
                {facts.subscription.currentPeriodEnd
                  ? `, until ${formatDate(facts.subscription.currentPeriodEnd)}`
                  : ''}
                .{' '}
                {can.has('billing.view') ? (
                  <Link href={routes.staff.subscription(facts.subscription.id)} className="text-link">
                    Open
                  </Link>
                ) : null}
              </p>
            ) : (
              <p className="text-body">No subscription.</p>
            )}
          </Card>

          {can.has('billing.manage') && !facts.subscription && status === 'PUBLISHED' ? (
            <Card as="section">
              <h2 className="text-h4">Give a free trial</h2>
              <ActionForm
                action={giveTrialAction}
                submitLabel="Give the trial"
                size="sm"
                hidden={{ organisationId: id }}
              >
                <FormSelect
                  name="planId"
                  label="Plan"
                  options={planOptions
                    .filter((p) => p.organisationType === organisation.type)
                    .map((p) => ({ value: p.id, label: p.name }))}
                />
                <FormTextField name="endsAt" label="Trial ends on" type="date" isRequired />
              </ActionForm>
            </Card>
          ) : null}

          <Card as="section">
            <h2 className="text-h4">Managers</h2>
            {facts.members.length === 0 ? <p className="text-body">No managers.</p> : null}
            <ul className="flex flex-col gap-md">
              {facts.members.map((m) => (
                <li key={m.userId} className="flex flex-col gap-xs">
                  <span className="text-body">
                    <Link href={routes.staff.user(m.userId)} className="text-link">
                      {[m.user.firstName, m.user.lastName].filter(Boolean).join(' ') || 'Unnamed'}
                    </Link>{' '}
                    ({m.user.email}) {m.status === 'PENDING' ? <Badge variant="warning">waiting</Badge> : null}
                  </span>
                  {can.has('organisations.removeManager') ? (
                    <ActionForm
                      action={removeManagerAction}
                      submitLabel="Remove manager"
                      variant="ghost"
                      size="sm"
                      hidden={{ organisationId: id, userId: m.userId }}
                      confirm="Remove this manager?"
                    >
                      <FormTextField name="reason" label="Reason" isRequired />
                    </ActionForm>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>

          {can.has('organisations.unpublish') && status === 'PUBLISHED' ? (
            <Card as="section">
              <h2 className="text-h4">Unpublish</h2>
              <p className="text-body">
                The page and its offers disappear and the subscription is paused. The managers are told.
              </p>
              <ActionForm
                action={unpublishOrganisationAction}
                submitLabel="Unpublish"
                variant="ghost"
                hidden={{ organisationId: id }}
                confirm="Unpublish this organisation?"
              >
                <FormTextField name="reason" label="Reason" multiline isRequired />
              </ActionForm>
            </Card>
          ) : null}
          {can.has('organisations.unpublish') && status === 'UNPUBLISHED' ? (
            <Card as="section">
              <h2 className="text-h4">Publish again</h2>
              <ActionForm
                action={republishOrganisationAction}
                submitLabel="Publish again"
                hidden={{ organisationId: id }}
              />
            </Card>
          ) : null}
          {can.has('organisations.delete') ? (
            <Card as="section">
              <h2 className="text-h4">Delete</h2>
              <p className="text-body">
                An organisation with a subscription that is not cancelled cannot be deleted. A published one must be
                unpublished first.
              </p>
              <ActionForm
                action={deleteOrganisationAction}
                submitLabel="Delete organisation"
                variant="danger"
                hidden={{ organisationId: id }}
                confirm="Delete this organisation for good?"
              >
                <FormTextField name="reason" label="Reason" isRequired />
                <FormTextField name="confirmation" label="Type DELETE to confirm" autoComplete="off" isRequired />
              </ActionForm>
            </Card>
          ) : null}
        </div>
      </Container>
      <Container className="flex flex-col gap-sm pb-xl">
        <h2 className="text-h4">History</h2>
        {timeline.length === 0 ? (
          <p className="text-body">Nothing recorded yet.</p>
        ) : (
          <AuditTable rows={timeline} caption="Events about this organisation" />
        )}
      </Container>
    </main>
  )
}
