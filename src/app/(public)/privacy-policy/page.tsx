import type { Metadata } from 'next'

import { LegalPage } from '@/components/content/legal-page'
import { privacy } from '@/content/legal'

export const metadata: Metadata = { title: privacy.title, description: privacy.description }

export default function PrivacyPage(): React.JSX.Element {
  return <LegalPage document={privacy} />
}
