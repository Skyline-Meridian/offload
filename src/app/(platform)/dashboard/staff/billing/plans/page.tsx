import { Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { moveSubscribersAction, retirePlanAction } from '@/actions/staff-billing'
import { ConfirmActionDialog } from '@/components/dashboard/confirm-action-dialog'
import { PlanForm } from '@/components/dashboard/plan-form'
import { Pager } from '@/components/dashboard/pager'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { ORG_TYPE_LABELS } from '@/lib/constants'
import { formatMoney } from '@/lib/format/money'
import { pageNumber, pageOfList } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import { listStaffPlans } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Plans' }

const intervalOptions = [
  { value: 'MONTH', label: 'Monthly' },
  { value: 'YEAR', label: 'Yearly' },
]

/**
 * Administrators only: one form to add a plan or set a new price, and the table of plans below it. Choosing the
 * pencil of a row opens that plan in the form through `?edit=<id>`.
 */
export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('plans.manage')
  const { edit, page: pageParam } = await searchParams
  const plans = await listStaffPlans()
  const editing = typeof edit === 'string' ? plans.find((plan) => plan.id === edit && plan.isActive) : undefined
  const list = pageOfList(plans, pageNumber(typeof pageParam === 'string' ? pageParam : undefined))
  return (
    <main>
      <PageHeader title="Plans" eyebrow="Administrators">
        A new price applies to new buyers at once. Current subscribers keep their price until you move them, and they
        are told.
      </PageHeader>
      <Container className="flex flex-col gap-lg py-xl">
        <Card as="section">
          <h2 className="text-h4">{editing ? `New price for ${editing.name}` : 'Add a plan'}</h2>
          <PlanForm
            existingKeys={plans.map((plan) => plan.key)}
            organisationTypes={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
            intervals={intervalOptions}
            cancelHref={routes.staff.plans}
            editing={
              editing
                ? {
                    id: editing.id,
                    key: editing.key,
                    name: editing.name,
                    organisationTypeLabel: ORG_TYPE_LABELS[editing.organisationType],
                    intervalLabel: editing.interval === 'YEAR' ? 'Yearly' : 'Monthly',
                    amount: editing.currentPricePence === null ? '' : (editing.currentPricePence / 100).toFixed(2),
                  }
                : undefined
            }
          />
        </Card>

        <StaffTable
          caption="Plans"
          empty="No plans yet"
          head={['Name', 'Key', 'Organisation type', 'Billed', 'Price', 'Subscribers', 'Status', 'Actions']}
        >
          {list.rows.map((plan) => (
            <Row key={plan.id}>
              <Cell>{plan.name}</Cell>
              <Cell>{plan.key}</Cell>
              <Cell>{ORG_TYPE_LABELS[plan.organisationType]}</Cell>
              <Cell>{plan.interval === 'YEAR' ? 'Yearly' : 'Monthly'}</Cell>
              <Cell>{plan.currentPricePence === null ? 'No price' : formatMoney(plan.currentPricePence)}</Cell>
              <Cell>{plan.subscribers}</Cell>
              <Cell>
                <Badge variant={plan.isActive ? 'success' : 'neutral'}>{plan.isActive ? 'Active' : 'Retired'}</Badge>
              </Cell>
              <Cell>
                {plan.isActive ? (
                  <div className="flex items-start gap-2xs">
                    <Link
                      href={`${routes.staff.plans}?edit=${plan.id}`}
                      aria-label={`Set a new price for ${plan.name}`}
                      title={`Set a new price for ${plan.name}`}
                      className="text-heading hover:text-accent transition-fast p-2xs"
                    >
                      <Icon icon={Pencil} size="md" />
                    </Link>
                    {plan.movable === 0 ? <span className="inline-block w-lg" aria-hidden="true" /> : null}
                    {plan.movable > 0 ? (
                      <ConfirmActionDialog
                        action={moveSubscribersAction}
                        hidden={{ planId: plan.id }}
                        icon="move"
                        variant="primary"
                        triggerLabel={`Move ${plan.movable} ${plan.movable === 1 ? 'subscriber' : 'subscribers'} of ${plan.name} to the current price`}
                        title="Move subscribers to the current price"
                        description={`${plan.movable} ${plan.movable === 1 ? 'subscriber' : 'subscribers'} of ${plan.name} on an older price ${plan.movable === 1 ? 'moves' : 'move'} to the current price from their next renewal and ${plan.movable === 1 ? 'is' : 'are'} told by email.`}
                        confirmLabel={plan.movable === 1 ? 'Move the subscriber' : 'Move subscribers'}
                      />
                    ) : null}
                    <ConfirmActionDialog
                      action={retirePlanAction}
                      hidden={{ planId: plan.id }}
                      icon="delete"
                      verify={{ value: plan.key, fieldName: 'confirmKey' }}
                      triggerLabel={`Retire ${plan.name}`}
                      title="Retire this plan"
                      description={`New buyers can no longer choose ${plan.name}. Current subscribers are not changed. A retired plan cannot be made active again from this page.`}
                      confirmLabel="Retire the plan"
                    />
                  </div>
                ) : null}
              </Cell>
            </Row>
          ))}
        </StaffTable>
        <Pager
          basePath={routes.staff.plans}
          params={{ edit: editing?.id }}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
