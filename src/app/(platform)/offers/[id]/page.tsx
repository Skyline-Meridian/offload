import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { LoginRequired } from '@/components/gates'
import { Container } from '@/components/layout/container'
import { ApplyBox } from '@/components/offers/apply-box'
import { OfferView } from '@/components/offers/offer-view'
import { LinkButton } from '@/components/ui/button'
import { routes } from '@/lib/routes'
import { getPlayerApplicationStatus } from '@/server/dal/applications'
import { getOfferPage } from '@/server/dal/offers'
import { getViewer } from '@/server/dal/viewer'
import { canApply } from '@/server/policies/offers'

export const metadata: Metadata = { title: 'Offer' }

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }): Promise<React.JSX.Element> {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const viewer = await getViewer()
  if (!viewer) return <LoginRequired next={routes.offer(id)} />

  const offer = await getOfferPage(id, { allowAnyStatusForOrganisationId: viewer.organisation?.id })
  if (!offer) notFound()

  let mode: 'apply' | 'applied' | 'reapply' | 'blocked' = 'blocked'
  let status: string | undefined
  let blockedReason = 'Only players can apply to offers.'
  if (viewer.role === 'PLAYER') {
    const existing = await getPlayerApplicationStatus(viewer.user.id, id)
    const open = canApply(viewer, {
      status: offer.status,
      expiresAt: offer.expiresAt,
      organisationStatus: offer.organisationStatus,
    })
    if (existing && existing !== 'WITHDRAWN') {
      mode = 'applied'
      status = existing
    } else if (open) {
      mode = existing === 'WITHDRAWN' ? 'reapply' : 'apply'
    } else if (offer.status !== 'PUBLISHED' || (offer.expiresAt !== null && offer.expiresAt <= new Date())) {
      blockedReason = 'This offer is closed.'
    } else if (offer.organisationStatus !== 'PUBLISHED') {
      blockedReason = 'This organisation is not taking applications.'
    } else if (!viewer.isVerified || !viewer.user.isEmailVerified) {
      blockedReason = 'Verify your email and your identity to apply.'
    } else {
      blockedReason = 'You cannot apply to this offer.'
    }
  }

  return (
    <main>
      <Container className="py-xl">
        <OfferView
          offer={offer}
          apply={
            <>
              {viewer.permissions.has('offers.moderate') ? (
                <LinkButton href={routes.staff.offer(id)} variant="ghost" className="self-start">
                  Moderate this offer
                </LinkButton>
              ) : null}
              <ApplyBox offerId={id} mode={mode} status={status} blockedReason={blockedReason} />
            </>
          }
        />
      </Container>
    </main>
  )
}
