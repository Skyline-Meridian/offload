'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { bulkApproveAction } from '@/actions/staff'
import { Cell, Row, StaffTable } from '@/components/dashboard/staff-table'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { formatDate } from '@/lib/format/date'
import { idleFormState } from '@/lib/form-state'
import { routes } from '@/lib/routes'
import type { QueueRow } from '@/lib/view-models/staff'

/** The waiting requests of one list, with a checkbox on each row for "Approve selected" (ADM-6.9). */
export function VerificationTable({ rows, caption }: { rows: QueueRow[]; caption: string }): React.JSX.Element {
  const [state, formAction] = useActionState(bulkApproveAction, idleFormState)
  const isOrganisations = rows[0]?.subject === 'ORGANISATION'
  return (
    <form action={formAction} className="flex flex-col gap-sm">
      <FormMessage state={state} />
      <StaffTable
        caption={caption}
        head={[
          'Select',
          'Name',
          isOrganisations ? 'Type' : 'Email',
          isOrganisations ? 'Possible duplicate' : 'Organisation',
          'Submitted',
          'Review',
        ]}
      >
        {rows.map((row) => (
          <Row key={row.id}>
            <Cell>
              <Checkbox name="requestIds" value={row.id}>
                <span className="sr-only">Select {row.name}</span>
              </Checkbox>
            </Cell>
            <Cell>{row.name}</Cell>
            <Cell>
              {isOrganisations
                ? row.organisationType
                  ? ORG_TYPE_LABELS[row.organisationType as OrgTypeKey]
                  : ''
                : row.email}
            </Cell>
            <Cell>
              {isOrganisations ? (
                row.duplicateName ? (
                  <Badge variant="warning">
                    {row.duplicateId ? (
                      <Link href={routes.staff.organisation(row.duplicateId)}>{row.duplicateName}</Link>
                    ) : (
                      row.duplicateName
                    )}
                  </Badge>
                ) : (
                  'None'
                )
              ) : (
                <>
                  {row.organisationName ?? ''} {row.isClaim ? <Badge>Claim</Badge> : null}
                </>
              )}
            </Cell>
            <Cell>{formatDate(row.submittedAt)}</Cell>
            <Cell>
              <Link href={routes.staff.review(row.id)} className="text-link">
                Review
              </Link>
            </Cell>
          </Row>
        ))}
      </StaffTable>
      <SubmitButton className="self-start">Approve selected</SubmitButton>
    </form>
  )
}
