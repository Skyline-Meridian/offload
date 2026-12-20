'use client'

import { submitManagerDocumentAction } from '@/actions/organisation'
import { submitIdentityDocument } from '@/actions/player'
import { EmailSection, NewsletterSection, PasswordSection } from '@/components/dashboard/settings-forms'
import { FormMessage } from '@/components/forms/form-message'
import { SubmitButton } from '@/components/forms/submit-button'
import { UploadField } from '@/components/forms/upload-field'
import { Alert } from '@/components/ui/alert'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useSection } from '@/hooks/use-section'
import type { AccountSettings } from '@/lib/view-models/account'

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

type Props = {
  /** Players and managers send their document through different actions. Staff have no identity document. */
  kind: 'PLAYER' | 'MANAGER' | 'STAFF'
  documentStatus: string
  account: AccountSettings
}

function DocumentUpload({ kind }: { kind: 'PLAYER' | 'MANAGER' }): React.JSX.Element {
  const { state, formAction, errors } = useSection(
    kind === 'PLAYER' ? submitIdentityDocument : submitManagerDocumentAction,
  )
  return (
    <form action={formAction} className="flex flex-col gap-sm">
      <FormMessage state={state} />
      <UploadField
        name="fileId"
        label="Passport, driving licence or ID card"
        purpose="IDENTITY_DOCUMENT"
        hint="PDF or image, up to 10 MB."
        errors={errors('fileId')}
      />
      <SubmitButton className="self-start" size="sm">
        Send for review
      </SubmitButton>
    </form>
  )
}

function IdentityDocumentCard({
  kind,
  documentStatus,
  isEmailVerified,
}: {
  kind: 'PLAYER' | 'MANAGER'
  documentStatus: string
  isEmailVerified: boolean
}): React.JSX.Element {
  const document = documentLabels[documentStatus] ?? documentLabels.NONE!
  const canUpload = isEmailVerified && documentStatus !== 'VERIFIED' && documentStatus !== 'AWAITING_REVIEW'
  return (
    <Card as="section">
      <div className="flex flex-wrap items-center gap-sm">
        <h2 className="text-h4">Identity document</h2>
        <Badge variant={document.variant}>{document.label}</Badge>
      </div>
      <p className="text-body">{document.text}</p>
      {!isEmailVerified ? (
        <Alert variant="info">Verify your email first. Then you can send your document.</Alert>
      ) : null}
      {canUpload ? <DocumentUpload kind={kind} /> : null}
    </Card>
  )
}

/**
 * The right column of the profile page, for every role: the email (verified or not, and how to change it), the identity
 * document, the password and the newsletter.
 */
export function AccountPanel({ kind, documentStatus, account }: Props): React.JSX.Element {
  return (
    <div id="verification" className="flex flex-col gap-md">
      <EmailSection
        email={account.email}
        pendingEmail={account.pendingEmail}
        isEmailVerified={account.isEmailVerified}
      />
      {kind === 'STAFF' ? null : (
        <IdentityDocumentCard kind={kind} documentStatus={documentStatus} isEmailVerified={account.isEmailVerified} />
      )}
      <PasswordSection />
      <NewsletterSection
        state={account.newsletterState}
        email={account.email}
        cooldownSeconds={account.newsletterCooldownSeconds}
        resends={account.newsletterResends}
      />
    </div>
  )
}
