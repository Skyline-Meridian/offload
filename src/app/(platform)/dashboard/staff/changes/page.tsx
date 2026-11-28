import type { Metadata } from 'next'
import Link from 'next/link'

import { decideChangeAction } from '@/actions/staff'
import { Pager } from '@/components/dashboard/pager'
import { ActionForm, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { formatDate } from '@/lib/format/date'
import { pageNumber } from '@/lib/pagination'
import { routes } from '@/lib/routes'
import { listPendingChanges } from '@/server/dal/staff-verification'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Organisation changes' }

export default async function ChangesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  await requirePermission('verification.review')
  const params = await searchParams
  const list = await listPendingChanges(pageNumber(typeof params.page === 'string' ? params.page : undefined))
  return (
    <main>
      <PageHeader title="Organisation changes" eyebrow="Staff">
        Name, country, registration number and document changes of published organisations wait here.
      </PageHeader>
      <Container className="flex flex-col gap-md py-xl">
        {list.rows.length === 0 ? (
          <EmptyState title="Nothing to review" />
        ) : (
          list.rows.map((change) => (
            <Card as="article" key={change.id}>
              <h2 className="text-h4">
                <Link href={routes.staff.organisation(change.organisationId)} className="text-link">
                  {change.organisationName}
                </Link>
              </h2>
              <p className="text-hint">Asked on {formatDate(change.requestedAt)}</p>
              <ul className="flex flex-col gap-2xs">
                {change.changes.map((c) => (
                  <li key={c.label} className="text-body">
                    <strong>{c.label}:</strong> {c.before} → {c.after}
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-md md:flex-row md:items-start">
                <ActionForm
                  action={decideChangeAction}
                  submitLabel="Approve"
                  hidden={{ changeId: change.id, decision: 'approve' }}
                />
                <ActionForm
                  action={decideChangeAction}
                  submitLabel="Reject"
                  variant="ghost"
                  hidden={{ changeId: change.id, decision: 'reject' }}
                >
                  <FormTextField name="reason" label="Reason (sent to the managers)" multiline isRequired />
                </ActionForm>
              </div>
            </Card>
          ))
        )}
        <Pager basePath={routes.staff.changes} params={{}} page={list.page} hasNext={list.hasNext} total={list.total} />
      </Container>
    </main>
  )
}
