import Image from 'next/image'

import { ContentTabs } from '@/components/content/content-tabs'
import { Container } from '@/components/layout/container'
import { LinkButton } from '@/components/ui/button'
import { benefits, homeIntro, sponsors, testimonials, whyChoose } from '@/content/home'
import { leagueTables } from '@/content/leagues'
import { SITE_NAME } from '@/lib/constants'
import { routes } from '@/lib/routes'

function SectionTitle({
  id,
  eyebrow,
  children,
}: {
  id: string
  eyebrow?: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-xs text-center">
      {eyebrow ? <p className="text-eyebrow">{eyebrow}</p> : null}
      <h2 id={id} className="text-h2">
        {children}
      </h2>
    </div>
  )
}

/** The photo hero: the logo on the photo of a player, with the call to action under it. */
export function HomeHero(): React.JSX.Element {
  return (
    <section className="on-dark bg-heading relative overflow-hidden py-4xl" aria-labelledby="home-title">
      <Image src="/images/home/hero-background.jpeg" alt="" fill priority sizes="100vw" className="object-cover" />
      <div className="bg-overlay fill-parent" aria-hidden="true" />
      <Container className="relative flex min-h-thread flex-col items-center justify-center gap-lg text-center">
        <h1 id="home-title" className="sr-only">
          {SITE_NAME}: women’s rugby recruitment
        </h1>
        <Image src="/images/brand/logo-white.svg" alt={SITE_NAME} width={320} height={72} priority />
        <p className="text-subtitle">{homeIntro.tagline}</p>
        <LinkButton href={routes.register}>{homeIntro.button}</LinkButton>
      </Container>
    </section>
  )
}

export function HomeIntro(): React.JSX.Element {
  return (
    <section className="py-3xl" aria-labelledby="what-is-offload">
      <Container className="grid items-center gap-xl md:grid-cols-2">
        <div className="flex flex-col items-start gap-sm">
          <p className="text-eyebrow">{homeIntro.eyebrow}</p>
          <h2 id="what-is-offload" className="text-h2">
            {homeIntro.title}
          </h2>
          <p className="text-h4">{homeIntro.tagline}</p>
          <p className="text-body">{homeIntro.text}</p>
          <LinkButton href={routes.register}>{homeIntro.button}</LinkButton>
        </div>
        <div className="grid grid-cols-2 gap-sm">
          {homeIntro.images.map((image) => (
            <div key={image.src} className="relative aspect-square">
              <Image src={image.src} alt={image.alt} fill sizes="25vw" className="object-cover" />
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function HomeSponsors(): React.JSX.Element {
  return (
    <section className="bg-surface py-2xl" aria-labelledby="sponsors">
      <Container className="flex flex-col gap-lg">
        <SectionTitle id="sponsors">Our sponsors</SectionTitle>
        <ul className="flex flex-wrap items-center justify-center gap-xl">
          {sponsors.map((sponsor) => (
            <li key={sponsor.src} className="relative size-avatar-xl">
              <Image src={sponsor.src} alt={sponsor.alt} fill sizes="16rem" className="object-contain" />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

export function HomeWhyChoose(): React.JSX.Element {
  return (
    <section className="py-3xl" aria-labelledby="why-offload">
      <Container className="flex flex-col gap-xl">
        <SectionTitle id="why-offload">Why choose Offload?</SectionTitle>
        <ul className="grid gap-md md:grid-cols-3">
          {whyChoose.map((block) => (
            <li key={block.title} className="on-dark bg-heading relative flex overflow-hidden">
              {block.image ? <Image src={block.image} alt="" fill sizes="33vw" className="object-cover" /> : null}
              <div className="bg-overlay fill-parent" aria-hidden="true" />
              <div className="relative flex flex-col items-start gap-sm p-lg">
                <h3 className="text-h3">{block.title}</h3>
                <p className="text-body">{block.text}</p>
                <ul className="text-body flex flex-col gap-2xs">
                  {block.points.map((point) => (
                    <li key={point}>✅ {point}</li>
                  ))}
                </ul>
                <LinkButton href={routes.register}>{block.button}</LinkButton>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

export function HomeTestimonials(): React.JSX.Element {
  return (
    <section className="bg-surface py-3xl" aria-labelledby="testimonials">
      <Container className="flex flex-col gap-xl">
        <SectionTitle id="testimonials">Testimonials</SectionTitle>
        <ul className="grid gap-md md:grid-cols-3">
          {testimonials.map((t) => (
            <li key={t.name}>
              <figure className="bg-white border-thin border-border flex h-full flex-col gap-sm p-md">
                <blockquote className="text-body">{t.quote}</blockquote>
                <figcaption className="mt-auto flex items-center gap-sm">
                  <span className="relative size-avatar-md shrink-0 overflow-hidden rounded-full">
                    <Image src={t.image} alt="" fill sizes="3rem" className="object-cover" />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-label">{t.name}</span>
                    <span className="text-hint">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

export function HomeBenefits(): React.JSX.Element {
  return (
    <section className="py-3xl" aria-labelledby="benefits">
      <Container className="flex flex-col gap-lg">
        <SectionTitle id="benefits">Offload benefits</SectionTitle>
        <ContentTabs
          label="Benefits by audience"
          items={benefits.map((b) => ({
            id: b.id,
            label: b.label,
            content: (
              <ul className="text-body flex list-disc flex-col gap-xs pl-lg">
                {b.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ),
          }))}
        />
      </Container>
    </section>
  )
}

export function HomeLeagues(): React.JSX.Element {
  return (
    <section className="bg-surface py-3xl" aria-labelledby="leagues">
      <Container className="flex flex-col gap-lg">
        <SectionTitle id="leagues">League table</SectionTitle>
        <ContentTabs
          label="League tables by country"
          items={leagueTables.map((table) => ({
            id: table.id,
            label: table.label,
            content: (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <caption className="sr-only">{table.label}</caption>
                  <thead>
                    <tr className="bg-white">
                      <th scope="col" className="text-label px-sm py-xs">
                        Label
                      </th>
                      <th scope="col" className="text-label px-sm py-xs">
                        Teams
                      </th>
                      <th scope="col" className="text-label px-sm py-xs">
                        Dates
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row) => (
                      <tr key={row.league} className="border-thin border-border">
                        <th scope="row" className="text-label px-sm py-xs align-top">
                          {row.league}
                        </th>
                        <td className="text-body px-sm py-xs align-top">{row.teams}</td>
                        <td className="text-body px-sm py-xs align-top">{row.dates}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          }))}
        />
      </Container>
    </section>
  )
}
