import { Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { expireDiscountAction } from '@/actions/staff-billing'
import { ConfirmActionDialog } from '@/components/dashboard/confirm-action-dialog'
import { DiscountForm } from '@/components/dashboard/discount-form'
import { Pager } from '@/components/dashboard/pager'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { formatDate, toDateInputValue } from '@/lib/format/date'
import { pageNumber, pageOfList } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import { listPlanOptions, listStaffDiscountCodes } from '@/server/dal/staff-billing'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Discount codes' }

const durationLabels = {
  ONCE: 'First payment only',
  REPEATING: 'For some months',
  FOREVER: 'For as long as they subscribe',
} as const

/**
 * One form to make a code or change the limits of one, and the table of codes below it. Choosing the pencil of a
 * row opens that code in the form through `?edit=<id>`.
 */
export default async function DiscountCodesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const viewer = await requirePermission('billing.view')
  const { edit, page: pageParam } = await searchParams
  const [codes, plans] = await Promise.all([listStaffDiscountCodes(), listPlanOptions()])
  const list = pageOfList(codes, pageNumber(typeof pageParam === 'string' ? pageParam : undefined))
  const canManage = viewer.permissions.has('billing.manage')
  const editing = typeof edit === 'string' ? codes.find((code) => code.id === edit && code.isActive) : undefined
  const lasts = (code: (typeof codes)[number]): string =>
    `${durationLabels[code.duration]}${code.durationMonths ? ` (${code.durationMonths} months)` : ''}`
  const planNames = (code: (typeof codes)[number]): string =>
    code.plans.length ? code.plans.map((p) => p.plan.name).join(', ') : 'Every plan'

  return (
    <main>
      <PageHeader title="Discount codes" eyebrow="Staff" />
      <Container className="flex flex-col gap-lg py-xl">
        {canManage ? (
          <Card as="section">
            <h2 className="text-h4">{editing ? `Limits of ${editing.code}` : 'New code'}</h2>
            <DiscountForm
              activeCodes={codes.filter((code) => code.isActive).map((code) => code.code)}
              plans={plans.map((p) => ({ value: p.id, label: p.name }))}
              durations={Object.entries(durationLabels).map(([value, label]) => ({ value, label }))}
              cancelHref={routes.staff.discountCodes}
              editing={
                editing
                  ? {
                      id: editing.id,
                      code: editing.code,
                      percentOff: `${editing.percentOff}%`,
                      lasts: lasts(editing),
                      plans: planNames(editing),
                      expiresAt: toDateInputValue(editing.expiresAt),
                      maxRedemptions: editing.maxRedemptions?.toString() ?? '',
                    }
                  : undefined
              }
            />
          </Card>
        ) : null}

        <StaffTable
          caption="Discount codes"
          head={['Code', 'Percent off', 'Lasts', 'Plans', 'Used', 'Last day', 'Status', canManage ? 'Actions' : '']}
          empty="No codes yet"
        >
          {list.rows.map((code) => (
            <Row key={code.id}>
              <Cell>{code.code}</Cell>
              <Cell>{code.percentOff}%</Cell>
              <Cell>{lasts(code)}</Cell>
              <Cell>{planNames(code)}</Cell>
              <Cell>
                {code.timesRedeemed}
                {code.maxRedemptions ? ` of ${code.maxRedemptions}` : ''}
              </Cell>
              <Cell>{code.expiresAt ? formatDate(code.expiresAt) : 'None'}</Cell>
              <Cell>
                <Badge variant={code.isActive ? 'success' : 'neutral'}>{code.isActive ? 'Active' : 'Expired'}</Badge>
              </Cell>
              <Cell>
                {canManage && code.isActive ? (
                  <div className="flex items-start gap-2xs">
                    <Link
                      href={`${routes.staff.discountCodes}?edit=${code.id}`}
                      aria-label={`Change the limits of ${code.code}`}
                      title={`Change the limits of ${code.code}`}
                      className="text-heading hover:text-accent transition-fast p-2xs"
                    >
                      <Icon icon={Pencil} size="md" />
                    </Link>
                    <ConfirmActionDialog
                      action={expireDiscountAction}
                      hidden={{ discountId: code.id }}
                      icon="delete"
                      verify={{ value: code.code, fieldName: 'confirmCode' }}
                      triggerLabel={`Expire ${code.code}`}
                      title="Expire this code"
                      description={`${code.code} can no longer be used by anyone new. People who already use it keep their discount. An expired code cannot be made active again.`}
                      confirmLabel="Expire the code"
                    />
                  </div>
                ) : null}
              </Cell>
            </Row>
          ))}
        </StaffTable>
        <Pager
          basePath={routes.staff.discountCodes}
          params={{ edit: editing?.id }}
          page={list.page}
          hasNext={list.hasNext}
          total={list.total}
        />
      </Container>
    </main>
  )
}
