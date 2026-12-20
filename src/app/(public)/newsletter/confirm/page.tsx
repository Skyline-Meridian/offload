import type { Metadata } from 'next'

import { NewsletterConfirmForm } from '@/components/forms/newsletter-confirm-form'
import { AuthPage } from '@/components/layout/auth-page'
import { Alert } from '@/components/ui/alert'
import { newsletterTexts } from '@/lib/messages'
import { describeConfirmLink } from '@/server/services/newsletter/guests'

const text = newsletterTexts.confirmPage

export const metadata: Metadata = { title: text.title, robots: { index: false } }

/**
 * The link in the confirmation email opens this page. A button confirms, so a mail scanner that opens the link cannot
 * subscribe anyone. A footer sign-up is asked what to call the person (both names optional); an account holder is not.
 */
export default async function NewsletterConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<React.JSX.Element> {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''
  const kind = token ? await describeConfirmLink(token) : null
  if (!kind) {
    return (
      <AuthPage title={text.title}>
        <Alert variant="error">{text.invalid}</Alert>
      </AuthPage>
    )
  }
  const askName = kind === 'guest'
  return (
    <AuthPage title={text.title} intro={askName ? text.introGuest : text.introMember}>
      <NewsletterConfirmForm token={token} askName={askName} />
    </AuthPage>
  )
}
