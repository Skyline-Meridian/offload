import type { Metadata } from 'next'

import { NewsletterConfirmForm } from '@/components/forms/newsletter-confirm-form'
import { AuthPage } from '@/components/layout/auth-page'
import { Alert } from '@/components/ui/alert'
import { isConfirmLinkValid } from '@/server/services/newsletter/guests'

export const metadata: Metadata = { title: 'Confirm your subscription', robots: { index: false } }

/**
 * The link in the confirmation email opens this page. A button confirms, so a mail scanner that opens the link cannot
 * subscribe anyone. The page asks what to call the person; both names are optional.
 */
export default async function NewsletterConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''
  if (!token || !(await isConfirmLinkValid(token))) {
    return (
      <AuthPage title="Confirm your subscription">
        <Alert variant="error">This link has expired or was already used. You can sign up again in the footer.</Alert>
      </AuthPage>
    )
  }
  return (
    <AuthPage title="Confirm your subscription" intro="What shall we call you? Both names are optional.">
      <NewsletterConfirmForm token={token} />
    </AuthPage>
  )
}
