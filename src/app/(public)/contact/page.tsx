import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ImageHeader } from '@/components/content/image-header'
import { ContactForm } from '@/components/forms/contact-form'
import { Container } from '@/components/layout/container'
import { contactDetails } from '@/content/about'
import { getSetting } from '@/server/settings'

export const metadata: Metadata = { title: 'Contact', description: 'Get in touch with the Offload team.' }

async function SupportEmail(): Promise<React.JSX.Element | null> {
  const email = await getSetting<string>('support.email')
  if (!email) return null
  return (
    <div className="flex flex-col">
      <dt className="text-label">Email address</dt>
      <dd className="text-body">
        <a href={`mailto:${email}`} className="text-link">
          {email}
        </a>
      </dd>
    </div>
  )
}

export default function ContactPage(): React.JSX.Element {
  return (
    <main>
      <ImageHeader title={contactDetails.title} eyebrow={contactDetails.eyebrow} image="/images/contact/header.jpg">
        {contactDetails.intro}
      </ImageHeader>
      <Container className="grid gap-xl py-3xl md:grid-cols-2">
        <dl className="flex flex-col gap-md">
          <div className="flex flex-col">
            <dt className="text-label">Headquarter</dt>
            <dd className="text-body">{contactDetails.headquarters}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-label">Opening hours</dt>
            <dd className="text-body">{contactDetails.hours}</dd>
          </div>
          <Suspense fallback={null}>
            <SupportEmail />
          </Suspense>
          <div className="flex flex-col">
            <dt className="text-label">Phone number</dt>
            <dd className="text-body">{contactDetails.phone}</dd>
          </div>
        </dl>
        <section className="flex flex-col gap-sm" aria-labelledby="write-to-us">
          <h2 id="write-to-us" className="text-h3">
            We would love to hear from you
          </h2>
          <p className="text-hint">Your email address will not be published. Required fields are marked *</p>
          <ContactForm />
        </section>
      </Container>
    </main>
  )
}
