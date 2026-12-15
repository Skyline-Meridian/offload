import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  approveRequestAction,
  rejectRequestAction,
  revokeUserAction,
  unpublishOrganisationAction,
} from '@/actions/staff'
import { ReviewDocuments } from '@/components/dashboard/review-documents'
import { ActionForm, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ORG_TYPE_LABELS, type OrgTypeKey } from '@/lib/constants'
import { countryName, countryNames } from '@/lib/countries'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import { REASON_MAX } from '@/lib/validation/staff'
import { getReview } from '@/server/dal/staff-verification'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Review' }

function Detail({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col">
      <dt className="text-hint">{label}</dt>
      <dd className="text-body">{children || 'Not given'}</dd>
    </div>
  )
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ requestId: string }>
}): Promise<React.JSX.Element> {
  await requirePermission('verification.review')
  const { requestId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) notFound()
  const review = await getReview(requestId)
  if (!review) notFound()

  const subjectLabel =
    review.subject === 'PLAYER' ? 'Player' : review.subject === 'MANAGER' ? 'Manager' : 'Organisation'
  const pending = review.status === 'PENDING'
  const approved = review.status === 'APPROVED'
  return (
    <main>
      <PageHeader
        title={
          review.organisation && review.subject === 'ORGANISATION'
            ? review.organisation.name
            : (review.person?.name ?? 'Review')
        }
        eyebrow={`${subjectLabel} review`}
      />
      <Container className="grid gap-lg py-xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <Card as="section">
            <div className="flex flex-wrap items-center gap-sm">
              <h2 className="text-h4">Request</h2>
              <Badge variant={pending ? 'warning' : approved ? 'success' : 'neutral'}>
                {review.status.toLowerCase()}
              </Badge>
              {review.isClaim ? <Badge>Claim of an existing organisation</Badge> : null}
            </div>
            <dl className="grid gap-sm md:grid-cols-2">
              <Detail label="Sent">{formatDate(review.submittedAt)}</Detail>
              {review.person ? (
                <>
                  <Detail label="Name">
                    <Link href={routes.staff.user(review.person.id)} className="text-link">
                      {review.person.name}
                    </Link>
                  </Detail>
                  <Detail label="Email">
                    {review.person.email}{' '}
                    {review.person.isEmailVerified ? (
                      <Badge variant="success">verified</Badge>
                    ) : (
                      <Badge variant="warning">not verified</Badge>
                    )}
                  </Detail>
                  <Detail label="Date of birth">
                    {review.person.dateOfBirth ? formatDate(review.person.dateOfBirth) : ''}
                  </Detail>
                  <Detail label="Nationalities">{countryNames(review.person.nationalities).join(', ')}</Detail>
                </>
              ) : null}
              {review.organisation ? (
                <>
                  <Detail label="Organisation">
                    <Link href={routes.staff.organisation(review.organisation.id)} className="text-link">
                      {review.organisation.name}
                    </Link>{' '}
                    ({ORG_TYPE_LABELS[review.organisation.type as OrgTypeKey]},{' '}
                    {review.organisation.status.toLowerCase()})
                  </Detail>
                  <Detail label="Country">{countryName(review.organisation.country)}</Detail>
                  <Detail label="Registration number">{review.organisation.registrationNumber ?? ''}</Detail>
                  <Detail label="Website">{review.organisation.website ?? ''}</Detail>
                  <Detail label="Managers">{review.organisation.managers.join(', ')}</Detail>
                </>
              ) : null}
            </dl>
            {review.duplicate ? (
              <Alert variant="warning">
                Possible duplicate of{' '}
                <Link href={routes.staff.organisation(review.duplicate.id)} className="text-link">
                  {review.duplicate.name}
                </Link>
                {review.duplicate.city ? `, ${review.duplicate.city}` : ''}.
              </Alert>
            ) : null}
          </Card>

          <Card as="section">
            <h2 className="text-h4">Earlier decisions</h2>
            {review.history.length === 0 ? (
              <p className="text-body">None.</p>
            ) : (
              <ul className="flex flex-col gap-2xs">
                {review.history.map((h) => (
                  <li key={h.id} className="text-body">
                    {h.decidedAt ? formatDate(h.decidedAt) : 'Not decided'}: {h.status.toLowerCase()}
                    {h.reason ? ` (${h.reason})` : ''}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {pending ? (
            <Card as="section">
              <h2 className="text-h4">Decision</h2>
              <ActionForm action={approveRequestAction} submitLabel="Approve" hidden={{ requestId }} />
              <ActionForm action={rejectRequestAction} submitLabel="Reject" variant="ghost" hidden={{ requestId }}>
                <FormTextField
                  name="reason"
                  label="Reason (sent to the person)"
                  multiline
                  isRequired
                  maxLength={REASON_MAX}
                />
              </ActionForm>
            </Card>
          ) : null}

          {approved && review.subject !== 'ORGANISATION' && review.person?.documentStatus === 'VERIFIED' ? (
            <Card as="section">
              <h2 className="text-h4">Withdraw verification</h2>
              <ActionForm
                action={revokeUserAction}
                submitLabel="Withdraw verification"
                variant="danger"
                hidden={{ userId: review.person.id }}
                confirm="Withdraw this verification?"
              >
                <FormTextField name="reason" label="Reason" multiline isRequired maxLength={REASON_MAX} />
              </ActionForm>
            </Card>
          ) : null}
          {approved && review.subject === 'ORGANISATION' && review.organisation?.status === 'PUBLISHED' ? (
            <Card as="section">
              <h2 className="text-h4">Withdraw approval</h2>
              <p className="text-body">This unpublishes the organisation and pauses its subscription.</p>
              <ActionForm
                action={unpublishOrganisationAction}
                submitLabel="Unpublish"
                variant="danger"
                hidden={{ organisationId: review.organisation.id }}
                confirm="Unpublish this organisation?"
              >
                <FormTextField name="reason" label="Reason" multiline isRequired maxLength={REASON_MAX} />
              </ActionForm>
            </Card>
          ) : null}
        </div>

        <Card as="section">
          <h2 className="text-h4">Documents</h2>
          <ReviewDocuments documents={review.documents} />
        </Card>
      </Container>
    </main>
  )
}
