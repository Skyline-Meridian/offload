import type { Metadata } from 'next'

import { changeDiscountLimitsAction, createDiscountAction, expireDiscountAction } from '@/actions/staff-billing'
import { ActionForm, FormSelect, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { toDateInputValue } from '@/lib/format/date'
import { listPlanOptions, listStaffDiscountCodes } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Discount codes' }

const durationLabels = {
  ONCE: 'First payment only',
  REPEATING: 'For some months',
  FOREVER: 'For as long as they subscribe',
} as const

export default async function DiscountCodesPage(): Promise<React.JSX.Element> {
  const viewer = await requirePermission('billing.view')
  const [codes, plans] = await Promise.all([listStaffDiscountCodes(), listPlanOptions()])
  const canManage = viewer.permissions.has('billing.manage')
  return (
    <main>
      <PageHeader title="Discount codes" eyebrow="Staff" />
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        {canManage ? (
          <Card as="section">
            <h2 className="text-h4">New code</h2>
            <ActionForm action={createDiscountAction} submitLabel="Create the code">
              <FormTextField
                name="code"
                label="Code"
                isRequired
                hint="Letters, numbers, hyphens and underscores. Shown in capitals."
              />
              <FormTextField name="percentOff" label="Percent off" type="number" isRequired />
              <FormSelect
                name="duration"
                label="How long it lasts"
                options={Object.entries(durationLabels).map(([value, label]) => ({ value, label }))}
              />
              <FormTextField name="durationMonths" label="Months (when it lasts for some months)" type="number" />
              <Select
                name="planIds"
                label="Plans"
                multiple
                options={plans.map((p) => ({ value: p.id, label: p.name }))}
                hint="Choose none for every plan. Hold Ctrl (Cmd on a Mac) to choose several."
              />
              <FormTextField name="expiresAt" label="Last day it can be used (optional)" type="date" />
              <FormTextField name="maxRedemptions" label="Most times it can be used (optional)" type="number" />
            </ActionForm>
          </Card>
        ) : null}
        <ul className="flex flex-col gap-md">
          {codes.length === 0 ? <li className="text-body">No codes yet.</li> : null}
          {codes.map((code) => (
            <li key={code.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-sm">
                  <h2 className="text-h5">{code.code}</h2>
                  <Badge variant={code.isActive ? 'success' : 'neutral'}>{code.isActive ? 'Active' : 'Expired'}</Badge>
                </div>
                <p className="text-body">
                  {code.percentOff}% off, {durationLabels[code.duration].toLowerCase()}
                  {code.durationMonths ? ` (${code.durationMonths} months)` : ''}. Used {code.timesRedeemed}
                  {code.maxRedemptions ? ` of ${code.maxRedemptions}` : ''} times.
                  {code.plans.length ? ` Plans: ${code.plans.map((p) => p.plan.name).join(', ')}.` : ' Every plan.'}
                </p>
                {canManage && code.isActive ? (
                  <>
                    <ActionForm
                      action={changeDiscountLimitsAction}
                      submitLabel="Change limits"
                      variant="ghost"
                      size="sm"
                      hidden={{ discountId: code.id }}
                    >
                      <FormTextField
                        name="expiresAt"
                        label="Last day it can be used"
                        type="date"
                        defaultValue={toDateInputValue(code.expiresAt)}
                      />
                      <FormTextField
                        name="maxRedemptions"
                        label="Most times it can be used"
                        type="number"
                        defaultValue={code.maxRedemptions?.toString() ?? ''}
                      />
                    </ActionForm>
                    <ActionForm
                      action={expireDiscountAction}
                      submitLabel="Expire the code"
                      variant="ghost"
                      size="sm"
                      hidden={{ discountId: code.id }}
                      confirm="Expire this code?"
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
