import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { DeleteSection, ExportSection, SessionsSection } from '@/components/dashboard/settings-forms'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'
import { loginWithNext, routes } from '@/lib/routes'
import { getViewer } from '@/server/dal/viewer'

export const metadata: Metadata = { title: 'Account settings' }

/** Sessions, the copy of your data and deleting the account. Email, password and newsletter are on the profile. */
export default async function SettingsPage(): Promise<React.JSX.Element> {
  const viewer = await getViewer()
  if (!viewer) redirect(loginWithNext(routes.settings))
  return (
    <main>
      <PageHeader title="Account settings" eyebrow="User" />
      <Container className="grid items-start gap-lg py-xl lg:grid-cols-2">
        <div className="flex flex-col gap-lg">
          <SessionsSection />
          <ExportSection />
        </div>
        <DeleteSection />
      </Container>
    </main>
  )
}
