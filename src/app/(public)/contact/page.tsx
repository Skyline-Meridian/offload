import { Building2, Clock, Mail, Phone, type LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { Suspense } from 'react'

import { SectionTitle, TitleBar } from '@/components/content/section-title'
import { ContactForm } from '@/components/forms/contact-form'
import { Container } from '@/components/layout/container'
import { DirectoryHeader } from '@/components/layout/directory-header'
import { MapEmbed } from '@/components/shared/map-embed'
import { Icon } from '@/components/ui/icon'
import { contactDetails } from '@/content/about'
import { getSetting } from '@/server/settings'

export const metadata: Metadata = { title: 'Contact', description: 'Get in touch with the Offload team.' }

/** One contact detail: an orange icon, a title and the text under it. */
function Detail({
  icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-start gap-xs">
      <Icon icon={icon} size="lg" className="text-accent mt-2xs" />
      <div className="flex flex-col">
        <dt className="text-h5">{title}</dt>
        <dd className="text-hint">{children}</dd>
      </div>
    </div>
  )
}

async function SupportEmail(): Promise<React.JSX.Element | null> {
  const email = await getSetting<string>('support.email')
  if (!email) return null
  return (
    <Detail icon={Mail} title={contactDetails.email.title}>
      <a href={`mailto:${email}`} className="text-hint hover:text-accent">
        {email}
      </a>
    </Detail>
  )
}

export default function ContactPage(): React.JSX.Element {
  return (
    <main>
      <DirectoryHeader title={contactDetails.title} image="/images/contact/header.jpg" />
      <section className="py-4xl" aria-labelledby="contact-details">
        <Container className="grid items-start gap-xl px-lg md:grid-cols-2">
          <div className="flex flex-col items-start gap-sm">
            <p className="text-eyebrow">{contactDetails.eyebrow}</p>
            <h2 id="contact-details" className="text-title">
              {contactDetails.heading}
            </h2>
            <TitleBar narrow />
            <p className="text-body">{contactDetails.intro}</p>
          </div>
          <dl className="grid gap-lg lg:grid-cols-2">
            <Detail icon={Building2} title={contactDetails.headquarters.title}>
              {contactDetails.headquarters.text}
            </Detail>
            <Suspense fallback={null}>
              <SupportEmail />
            </Suspense>
            <Detail icon={Clock} title={contactDetails.hours.title}>
              {contactDetails.hours.text}
            </Detail>
            <Detail icon={Phone} title={contactDetails.phone.title}>
              {contactDetails.phone.text}
            </Detail>
          </dl>
        </Container>
      </section>
      <section className="pb-2xl" aria-label="Map">
        <Container>
          <MapEmbed
            query={contactDetails.mapQuery}
            address={contactDetails.mapQuery}
            title="Map of our location"
            size="tall"
          />
        </Container>
      </section>
      <section className="pb-4xl" aria-labelledby="write-to-us">
        <Container className="flex flex-col gap-lg px-lg">
          <div className="flex flex-col gap-sm">
            <SectionTitle id="write-to-us">{contactDetails.formTitle}</SectionTitle>
            <p className="text-hint text-center">
              Your email address will not be published. Required fields are marked *
            </p>
          </div>
          <div className="mx-auto w-5/6 md:w-4/5 lg:w-3/5">
            <ContactForm />
          </div>
        </Container>
      </section>
    </main>
  )
}
