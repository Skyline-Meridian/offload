import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import {
  DeleteSection,
  EmailSection,
  ExportSection,
  NewsletterSection,
  PasswordSection,
  SessionsSection,
} from '@/components/dashboard/settings-forms'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { loginWithNext, routes } from '@/lib/routes'
import { getAccountSettings } from '@/server/dal/account'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Account settings' }

export default async function SettingsPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.settings))
  const settings = await getAccountSettings(viewer.user.id)
  if (!settings) notFound()
  return (
    <main>
      <PageHeader title="Account settings" eyebrow="User" />
      <Container className="grid items-start gap-lg py-xl lg:grid-cols-2">
        <div className="flex flex-col gap-lg">
          <EmailSection email={settings.email} pendingEmail={settings.pendingEmail} />
          <NewsletterSection optedIn={settings.isNewsletterOptedIn} />
          <SessionsSection />
          <ExportSection />
        </div>
        <div className="flex flex-col gap-lg">
          <PasswordSection />
          <DeleteSection />
        </div>
      </Container>
    </main>
  )
}
