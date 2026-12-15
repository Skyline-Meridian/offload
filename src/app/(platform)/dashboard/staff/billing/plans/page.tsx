import type { Metadata } from 'next'

import { addPlanAction, changePlanPriceAction, moveSubscribersAction, retirePlanAction } from '@/actions/staff-billing'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ORG_TYPE_LABELS } from '@/lib/constants'
import { formatMoney } from '@/lib/format/money'
import { listStaffPlans } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Plans' }

/** Administrators only: add a plan, change its price, move subscribers to the new price, retire it. */
export default async function PlansPage(): Promise<React.JSX.Element> {
  await requirePermission('plans.manage')
  const plans = await listStaffPlans()
  return (
    <main>
      <PageHeader title="Plans" eyebrow="Administrators">
        A new price applies to new buyers at once. Current subscribers keep their price until you move them, and they
        are told.
      </PageHeader>
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <Card as="section">
          <h2 className="text-h4">Add a plan</h2>
          <ActionForm action={addPlanAction} submitLabel="Add the plan">
            <FormTextField
              name="key"
              label="Key"
              isRequired
              hint="Lower case letters, numbers and underscores, for example club_monthly."
            />
            <FormTextField name="name" label="Name" isRequired />
            <FormSelect
              name="organisationType"
              label="Organisation type"
              options={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
            />
            <FormSelect
              name="interval"
              label="Billed"
              options={[
                { value: 'MONTH', label: 'Monthly' },
                { value: 'YEAR', label: 'Yearly' },
              ]}
            />
            <FormTextField name="amount" label="Price in pounds" isRequired />
          </ActionForm>
        </Card>
        <ul className="flex flex-col gap-md">
          {plans.map((plan) => (
            <li key={plan.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-sm">
                  <h2 className="text-h5">{plan.name}</h2>
                  <Badge>{ORG_TYPE_LABELS[plan.organisationType]}</Badge>
                  <Badge variant={plan.isActive ? 'success' : 'neutral'}>{plan.isActive ? 'On sale' : 'Retired'}</Badge>
                </div>
                <p className="text-body">
                  {plan.currentPricePence === null ? 'No price' : formatMoney(plan.currentPricePence)} per{' '}
                  {plan.interval === 'YEAR' ? 'year' : 'month'}. {plan.subscribers} current subscribers.
                </p>
                {plan.isActive ? (
                  <>
                    <ActionForm
                      action={changePlanPriceAction}
                      submitLabel="Set the new price"
                      variant="ghost"
                      size="sm"
                      hidden={{ planId: plan.id }}
                    >
                      <FormTextField name="amount" label="New price in pounds" isRequired />
                    </ActionForm>
                    <ActionForm
                      action={moveSubscribersAction}
                      submitLabel="Move subscribers to the current price"
                      variant="ghost"
                      size="sm"
                      hidden={{ planId: plan.id }}
                      confirm="Move all subscribers to the current price from their next renewal? They are told by email."
                    />
                    <ActionForm
                      action={retirePlanAction}
                      submitLabel="Retire the plan"
                      variant="ghost"
                      size="sm"
                      hidden={{ planId: plan.id }}
                      confirm="Retire this plan? New buyers cannot choose it."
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
