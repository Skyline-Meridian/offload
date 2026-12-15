import type { Metadata } from 'next'

import { LegalPage } from '@/components/content/legal-page'
import { refund } from '@/content/legal'

export const metadata: Metadata = { title: refund.title, description: refund.description }

export default function RefundPage(): React.JSX.Element {
  return <LegalPage document={refund} />
}
