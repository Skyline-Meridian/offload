import type { Metadata } from 'next'

import { ContactForm } from '@/components/forms/contact-form'
import { Container } from '@/components/layout/container'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = { title: 'Contact', description: 'Get in touch with the Offload team.' }

export default function ContactPage(): React.JSX.Element {
  return (
    <main>
      <PageHeader title="Contact us" eyebrow="Get in touch">
        Tell us how we can help. We reply by email.
      </PageHeader>
      <Container size="narrow" className="py-xl">
        <ContactForm />
      </Container>
    </main>
  )
}
