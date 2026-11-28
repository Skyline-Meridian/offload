import { connection } from 'next/server'

import { Footer } from '@/components/layout/footer'
import { getSetting } from '@/server/settings'

export async function SiteFooter(): Promise<React.JSX.Element> {
  // The support address can change in the dashboard, so it is read per request and never frozen into the build.
  await connection()
  const supportEmail = await getSetting<string>('support.email')
  return <Footer supportEmail={supportEmail} year={new Date().getFullYear()} />
}
