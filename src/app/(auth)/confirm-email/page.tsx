import type { Metadata } from 'next'

import { confirmEmailChangeAction } from '@/actions/account'
import { ActionForm } from '@/components/forms/action-form'
import { AuthPage } from '@/components/layout/auth-page'
import { Alert } from '@/components/ui/alert'

export const metadata: Metadata = { title: 'Confirm your new email', robots: { index: false } }

/** The link in the email opens this page. A button confirms, so a mail scanner that opens the link cannot change the address. */
export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''
  if (!token) {
    return (
      <AuthPage title="Confirm your new email">
        <Alert variant="error">This link is not valid.</Alert>
      </AuthPage>
    )
  }
  return (
    <AuthPage title="Confirm your new email" intro="Use the button to change your email address.">
      <ActionForm action={confirmEmailChangeAction} submitLabel="Confirm the new email address" hidden={{ token }} />
    </AuthPage>
  )
}
