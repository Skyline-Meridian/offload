import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ResendVerification } from '@/components/auth/resend-verification'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { Alert } from '@/components/ui/alert'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { loginWithNext, routes } from '@/lib/routes'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Verification' }

const documentLabels: Record<string, { label: string; variant: BadgeVariant; text: string }> = {
  NONE: {
    label: 'Not sent',
    variant: 'neutral',
    text: 'Send a photo or PDF of an identity document for Offload to review.',
  },
  AWAITING_REVIEW: {
    label: 'Waiting for review',
    variant: 'warning',
    text: 'Offload is reviewing your document. You will get a notification when it is decided.',
  },
  VERIFIED: { label: 'Verified', variant: 'success', text: 'Your identity is verified.' },
  REJECTED: {
    label: 'Not approved',
    variant: 'error',
    text: 'Your document was not approved. Check the reason in your notifications and upload a new document.',
  },
  REVOKED: {
    label: 'Withdrawn',
    variant: 'error',
    text: 'Your verification was withdrawn. Upload a new document to be reviewed again.',
  },
}

export default async function VerificationPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.verification))
  if (viewer.isStaff) notFound()
  const document = documentLabels[viewer.user.documentStatus] ?? documentLabels.NONE!
  const uploadHref = viewer.role === 'PLAYER' ? routes.profile : routes.myOrganisation
  const canUpload =
    viewer.user.isEmailVerified &&
    viewer.user.documentStatus !== 'VERIFIED' &&
    viewer.user.documentStatus !== 'AWAITING_REVIEW'
  return (
    <main>
      <PageHeader title="Verification" eyebrow="User" />
      <Container size="narrow" className="flex flex-col gap-lg py-xl">
        <Card as="section">
          <div className="flex flex-wrap items-center gap-sm">
            <h2 className="text-h4">Email</h2>
            <Badge variant={viewer.user.isEmailVerified ? 'success' : 'warning'}>
              {viewer.user.isEmailVerified ? 'Verified' : 'Not verified'}
            </Badge>
          </div>
          {viewer.user.isEmailVerified ? (
            <p className="text-body">Your email address is verified.</p>
          ) : (
            <>
              <p className="text-body">We sent a link to your email address. Use it to verify your account.</p>
              <ResendVerification />
            </>
          )}
        </Card>
        <Card as="section">
          <div className="flex flex-wrap items-center gap-sm">
            <h2 className="text-h4">Identity document</h2>
            <Badge variant={document.variant}>{document.label}</Badge>
          </div>
          <p className="text-body">{document.text}</p>
          {!viewer.user.isEmailVerified ? (
            <Alert variant="info">Verify your email first. Then you can send your document.</Alert>
          ) : null}
          {canUpload ? (
            <LinkButton href={uploadHref} className="self-start">
              {viewer.user.documentStatus === 'NONE' ? 'Upload my document' : 'Upload a new document'}
            </LinkButton>
          ) : null}
        </Card>
      </Container>
    </main>
  )
}
