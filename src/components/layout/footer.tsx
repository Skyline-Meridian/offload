import { Mail, MapPin, Phone } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { NewsletterSignup } from '@/components/forms/newsletter-signup'
import { Container } from '@/components/layout/container'
import { footerCompanyLinks, footerQuickLinks, type NavItem } from '@/components/layout/nav-items'
import { CookieSettingsLink } from '@/components/layout/cookie-settings-link'
import { FacebookIcon, InstagramIcon, LinkedinIcon, YoutubeIcon } from '@/components/ui/brand-icons'
import { Icon } from '@/components/ui/icon'
import { SITE_NAME } from '@/lib/constants'

const socialLinks = [
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61569479797896', icon: FacebookIcon },
  { label: 'YouTube', href: 'https://www.youtube.com/@OffloadAgency', icon: YoutubeIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/offloadagency/', icon: LinkedinIcon },
  { label: 'Instagram', href: 'https://www.instagram.com/offload_agency/', icon: InstagramIcon },
] as const

function ColumnTitle({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-xs">
      <h2 className="text-nav text-white">{children}</h2>
      <span className="bg-accent h-2xs w-2xl" aria-hidden="true" />
    </div>
  )
}

function LinkColumn({ title, items }: { title: string; items: readonly NavItem[] }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-md">
      <ColumnTitle>{title}</ColumnTitle>
      <ul className="flex flex-col gap-2xs">
        {items.map((item) => (
          <li key={item.label}>
            <Link href={item.href ?? '/'} className="text-body text-white hover:text-accent">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Props = {
  supportEmail: string | null
  year: number
}

/** The site footer, as on the WordPress site: a dark photo with the contact details and the links over it. */
export function Footer({ supportEmail, year }: Props): React.JSX.Element {
  return (
    <footer className="on-dark bg-heading relative overflow-hidden py-3xl">
      <Image src="/images/brand/footer-tackle.png" alt="" fill sizes="100vw" className="object-cover" />
      <div className="bg-overlay fill-parent" aria-hidden="true" />
      <Container className="relative flex flex-col gap-xl">
        <div className="grid gap-xl md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-md">
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="flex flex-col gap-xs">
              <li className="flex items-center gap-xs">
                <Icon icon={MapPin} size="md" className="text-accent" />
                <span className="text-body">Online Company</span>
              </li>
              {supportEmail ? (
                <li className="flex items-center gap-xs">
                  <Icon icon={Mail} size="md" className="text-accent" />
                  <a href={`mailto:${supportEmail}`} className="text-body text-white hover:text-accent">
                    {supportEmail}
                  </a>
                </li>
              ) : null}
              <li className="flex items-center gap-xs">
                <Icon icon={Phone} size="md" className="text-accent" />
                <span className="text-body">Email us first</span>
              </li>
            </ul>
          </div>
          <LinkColumn title="Company" items={footerCompanyLinks} />
          <LinkColumn title="Quick links" items={footerQuickLinks} />
          <div className="flex flex-col gap-md">
            <ColumnTitle>Newsletter</ColumnTitle>
            <NewsletterSignup />
          </div>
        </div>
        <div className="border-text flex flex-wrap items-center justify-between gap-md border-t pt-md">
          <Image src="/images/brand/logo-white.svg" alt={SITE_NAME} width={160} height={46} />
          <div className="flex flex-col items-center gap-2xs">
            <p className="text-body">
              {SITE_NAME} © Copyright {year}. All rights reserved.
            </p>
            <CookieSettingsLink />
          </div>
          <ul className="flex items-center gap-md">
            {socialLinks.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="text-white hover:text-accent"
                >
                  <social.icon />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  )
}
