import type { Metadata } from 'next'

import { LegalPage } from '@/components/content/legal-page'
import { cookies } from '@/content/legal'

export const metadata: Metadata = { title: cookies.title, description: cookies.description }

export default function CookiePolicyPage(): React.JSX.Element {
  return <LegalPage document={cookies} />
}
