import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { closeOfferAction } from '@/actions/staff'
import { ActionForm, FormTextField } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { OfferView } from '@/components/offers/offer-view'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { REASON_MAX } from '@/lib/validation/staff'
import { getOfferPage } from '@/server/dal/offers'
import { getStaffOffer } from '@/server/dal/staff-organisations'
import { requirePermission } from '@/server/policies/staff'

export const metadata: Metadata = { title: 'Offer' }

/** Staff see the public details of an offer and can close it for breaking the terms. Nothing else (ADM-9.1). */
export default async function StaffOfferPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.JSX.Element> {
  await requirePermission('offers.moderate')
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [offer, state] = await Promise.all([getOfferPage(id, { anyStatus: true }), getStaffOffer(id)])
  if (!offer || !state) notFound()
  return (
    <main>
      <Container size="narrow" className="flex flex-col gap-lg py-xl">
        <OfferView
          offer={offer}
          apply={
            <Card as="section">
              <h2 className="text-h4">Moderation</h2>
              <p className="text-body">Status: {state.status.toLowerCase()}.</p>
              {state.closedReason ? <Alert variant="info">Closed. Reason: {state.closedReason}</Alert> : null}
              {state.status === 'PUBLISHED' ? (
                <ActionForm
                  action={closeOfferAction}
                  submitLabel="Close for breaking the terms"
                  variant="danger"
                  hidden={{ offerId: id }}
                  confirm="Close this offer? The managers are told why."
                >
                  <FormTextField
                    name="reason"
                    label="Reason (sent to the managers)"
                    multiline
                    isRequired
                    maxLength={REASON_MAX}
                  />
                </ActionForm>
              ) : (
                <p className="text-hint">Only a published offer can be closed.</p>
              )}
            </Card>
          }
        />
      </Container>
    </main>
  )
}
