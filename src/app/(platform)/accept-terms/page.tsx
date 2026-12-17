import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { acceptCurrentTerms } from '@/actions/account'
import { ActionForm } from '@/components/forms/action-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { loginWithNext, routes } from '@/lib/routes'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Accept the terms' }

export default async function AcceptTermsPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.acceptTerms))
  if (!viewer.mustAcceptTerms) redirect(routes.dashboard)
  return (
    <main>
      <PageHeader title="We've updated our terms" eyebrow="Terms" />
      <Container size="narrow" className="flex flex-col gap-md py-xl">
        <p className="text-body">
          Please read the{' '}
          <Link href={routes.terms} className="text-link">
            terms and conditions
          </Link>{' '}
          and accept them. You can keep using Offload while you read.
        </p>
        <ActionForm action={acceptCurrentTerms} submitLabel="I accept" />
      </Container>
    </main>
  )
}
