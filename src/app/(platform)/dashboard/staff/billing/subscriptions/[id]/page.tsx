import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  applyDiscountAction,
  cancelAtPeriodEndAction,
  cancelNowAction,
  cancelTrialAction,
  changePlanAction,
  extendPeriodAction,
  extendTrialAction,
  moveSubscriptionToCurrentPriceAction,
  refundAction,
} from '@/actions/staff-billing'
import { ConfirmActionDialog } from '@/components/dashboard/confirm-action-dialog'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDate, formatDateTime } from '@/lib/format/date'
import { formatMoney } from '@/lib/format/money'
import { routes } from '@/lib/routes'
import { getStaffSubscription } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Subscription' }

const statusLabels = {
  TRIALING: 'Trial',
  ACTIVE: 'Active',
  PAST_DUE: 'Payment failed',
  PAUSED: 'Paused',
  ENDED: 'Ended',
} as const

function Detail({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col">
      <dt className="text-hint">{label}</dt>
      <dd className="text-body">{children || 'None'}</dd>
    </div>
  )
}

export default async function StaffSubscriptionPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('billing.view')
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const sub = await getStaffSubscription(id)
  if (!sub) notFound()
  const canManage = viewer.permissions.has('billing.manage')
  const canChangePlans = viewer.permissions.has('plans.manage')
  const live = sub.status !== 'ENDED'
  const isTrial = sub.kind === 'TRIAL'
  const hidden = { subscriptionId: id }

  return (
    <main>
      <PageHeader title={sub.organisation.name} eyebrow={`${sub.plan.name}${isTrial ? ' (free trial)' : ''}`}>
        <Link href={routes.staff.billing} className="text-link">
          Back to subscriptions
        </Link>
      </PageHeader>
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <Card as="section">
            <div className="flex flex-wrap items-center gap-sm">
              <h2 className="text-h4">Subscription</h2>
              <Badge variant={sub.status === 'ACTIVE' || sub.status === 'TRIALING' ? 'success' : 'warning'}>
                {statusLabels[sub.status]}
              </Badge>
              {sub.isCancelledAtPeriodEnd ? <Badge variant="warning">ends at period end</Badge> : null}
            </div>
            <dl className="grid gap-sm md:grid-cols-2">
              <Detail label="Organisation">
                <Link href={routes.staff.organisation(sub.organisation.id)} className="text-link">
                  {sub.organisation.name}
                </Link>
              </Detail>
              <Detail label="Price">
                {sub.pricePence === null
                  ? 'Free'
                  : `${formatMoney(sub.pricePence)} per ${sub.plan.interval === 'YEAR' ? 'year' : 'month'}`}
              </Detail>
              <Detail label="Started">{formatDate(sub.startedAt)}</Detail>
              <Detail label={isTrial ? 'Trial ends' : 'Next payment or end'}>
                {sub.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : ''}
              </Detail>
              <Detail label="Discount">
                {sub.discountCode ? `${sub.discountCode.code} (${sub.discountCode.percentOff}% off)` : ''}
              </Detail>
              <Detail label="Ended">
                {sub.status === 'ENDED' ? `${sub.endedReason?.toLowerCase().replace('_', ' ') ?? ''}` : ''}
              </Detail>
            </dl>
          </Card>

          <Card as="section">
            <h2 className="text-h4">Payments</h2>
            {sub.payments.length === 0 ? (
              <p className="text-body">No payments yet.</p>
            ) : (
              <StaffTable caption="Payments" head={['Date', 'Invoice', 'Status', 'Amount', 'Refunded']}>
                {sub.payments.map((p) => (
                  <Row key={p.id}>
                    <Cell>{formatDateTime(p.paidAt ?? p.createdAt)}</Cell>
                    <Cell>{p.invoiceNumber ?? ''}</Cell>
                    <Cell>{p.status.toLowerCase()}</Cell>
                    <Cell>{formatMoney(p.amountPence)}</Cell>
                    <Cell>{p.amountRefundedPence > 0 ? formatMoney(p.amountRefundedPence) : ''}</Cell>
                  </Row>
                ))}
              </StaffTable>
            )}
          </Card>
        </div>

        {canManage ? (
          <div className="flex flex-col gap-md">
            {isTrial && live ? (
              <Card as="section">
                <h2 className="text-h4">Trial</h2>
                <ActionForm action={extendTrialAction} submitLabel="Extend the trial" size="sm" hidden={hidden}>
                  <FormTextField name="endsAt" label="New end date" type="date" isRequired />
                </ActionForm>
                <ActionForm
                  action={cancelTrialAction}
                  submitLabel="Cancel the trial"
                  variant="ghost"
                  size="sm"
                  hidden={hidden}
                  confirm="Cancel this trial now?"
                />
              </Card>
            ) : null}

            {!isTrial && live ? (
              <Card as="section">
                <h2 className="text-h4">Subscription actions</h2>
                {sub.canMoveToCurrentPrice && canChangePlans ? (
                  <div className="flex flex-col gap-xs">
                    <p className="text-body">
                      This subscription pays {sub.pricePence === null ? 'an older price' : formatMoney(sub.pricePence)}.
                      The current price of {sub.plan.name} is{' '}
                      {sub.currentPricePence === null ? 'not set' : formatMoney(sub.currentPricePence)}.
                    </p>
                    <ConfirmActionDialog
                      action={moveSubscriptionToCurrentPriceAction}
                      hidden={{ subscriptionId: id, planId: sub.plan.id }}
                      icon="move"
                      variant="primary"
                      triggerLabel="Move to the current price"
                      triggerText="Move to the current price"
                      title="Move to the current price"
                      description={`${sub.organisation.name} pays the current price of ${sub.plan.name} from its next renewal. The manager is told by email.`}
                      confirmLabel="Move to the current price"
                    />
                  </div>
                ) : null}
                <ActionForm action={extendPeriodAction} submitLabel="Extend the period" size="sm" hidden={hidden}>
                  <FormTextField
                    name="endsAt"
                    label="New end date of this period (the added time is free)"
                    type="date"
                    isRequired
                  />
                </ActionForm>
                <ActionForm action={changePlanAction} submitLabel="Change plan" size="sm" hidden={hidden}>
                  <FormSelect
                    name="planId"
                    label="Plan"
                    defaultValue={sub.plan.id}
                    options={sub.planOptions.map((p) => ({ value: p.id, label: p.name }))}
                  />
                </ActionForm>
                {sub.discountOptions.length > 0 ? (
                  <ActionForm action={applyDiscountAction} submitLabel="Apply a discount" size="sm" hidden={hidden}>
                    <FormSelect
                      name="discountCodeId"
                      label="Code"
                      options={sub.discountOptions.map((d) => ({
                        value: d.id,
                        label: `${d.code} (${d.percentOff}% off)`,
                      }))}
                    />
                  </ActionForm>
                ) : null}
                {!sub.isCancelledAtPeriodEnd ? (
                  <ActionForm
                    action={cancelAtPeriodEndAction}
                    submitLabel="Cancel at the end of the period"
                    variant="ghost"
                    size="sm"
                    hidden={hidden}
                    confirm="Cancel at the end of the period?"
                  />
                ) : null}
                <ActionForm
                  action={cancelNowAction}
                  submitLabel="End now"
                  variant="danger"
                  size="sm"
                  hidden={hidden}
                  confirm="End this subscription now? There is no automatic refund."
                />
              </Card>
            ) : null}

            {sub.payments.some(
              (p) => p.status === 'PAID' && p.stripeInvoiceId && p.amountPence > p.amountRefundedPence,
            ) ? (
              <Card as="section">
                <h2 className="text-h4">Refund</h2>
                <p className="text-hint">
                  Choose the amount case by case. It goes back to the original payment method.
                </p>
                {sub.payments
                  .filter((p) => p.status === 'PAID' && p.stripeInvoiceId && p.amountPence > p.amountRefundedPence)
                  .map((p) => (
                    <ActionForm
                      key={p.id}
                      action={refundAction}
                      submitLabel="Refund"
                      variant="ghost"
                      size="sm"
                      hidden={{ ...hidden, paymentId: p.id }}
                      confirm="Send this refund?"
                    >
                      <p className="text-label">
                        Payment of {formatMoney(p.amountPence)} on {formatDate(p.paidAt ?? p.createdAt)}
                      </p>
                      <FormTextField
                        name="amount"
                        label="Amount in pounds"
                        defaultValue={((p.amountPence - p.amountRefundedPence) / 100).toFixed(2)}
                        isRequired
                      />
                      <FormTextField name="reason" label="Reason" isRequired />
                      {live ? (
                        <Checkbox name="cancelAfter">
                          If this refunds the whole payment, also end the subscription now
                        </Checkbox>
                      ) : null}
                    </ActionForm>
                  ))}
              </Card>
            ) : null}
          </div>
        ) : null}
      </Container>
    </main>
  )
}
