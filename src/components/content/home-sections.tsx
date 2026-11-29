import { Check } from 'lucide-react'
import Image from 'next/image'

import { ContentTabs } from '@/components/content/content-tabs'
import { Container } from '@/components/layout/container'
import { LinkButton } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { benefits, homeIntro, sponsors, testimonials, whyChoose } from '@/content/home'
import { leagueTables } from '@/content/leagues'
import { SITE_NAME } from '@/lib/constants'
import { routes } from '@/lib/routes'

/** The orange line under the titles of the WordPress home page. */
function TitleBar({ narrow }: { narrow?: boolean }): React.JSX.Element {
  return <span className={narrow ? 'bg-accent h-2xs w-2xl' : 'bg-accent h-2xs w-4xl'} aria-hidden="true" />
}

function SectionTitle({
  id,
  bar = true,
  children,
}: {
  id: string
  bar?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-sm text-center">
      <h2 id={id} className="text-title">
        {children}
      </h2>
      {bar ? <TitleBar /> : null}
    </div>
  )
}

/** The photo hero: a rounded photo of a player with the outline logo across it. */
export function HomeHero(): React.JSX.Element {
  return (
    <section className="px-xs pt-xs" aria-labelledby="home-title">
      <div className="on-dark bg-heading min-h-hero rounded-pill relative flex items-center justify-center overflow-hidden">
        <Image src="/images/home/hero-background.jpeg" alt="" fill priority sizes="100vw" className="object-cover" />
        <h1 id="home-title" className="sr-only">
          {SITE_NAME}: women’s rugby recruitment
        </h1>
        <Image
          src="/images/brand/logo-white-outline.svg"
          alt={SITE_NAME}
          width={1200}
          height={347}
          priority
          className="max-w-content relative h-auto w-3/4"
        />
      </div>
    </section>
  )
}

export function HomeIntro(): React.JSX.Element {
  return (
    <section className="py-4xl" aria-labelledby="what-is-offload">
      <Container className="grid items-start gap-xl px-lg lg:grid-cols-2">
        <div className="relative aspect-2/3 overflow-hidden">
          <Image
            src={homeIntro.photo.src}
            alt={homeIntro.photo.alt}
            fill
            sizes="(min-width: 1025px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col items-start gap-sm">
          <p className="text-eyebrow">{homeIntro.eyebrow}</p>
          <h2 id="what-is-offload" className="text-title">
            {homeIntro.title}
          </h2>
          <TitleBar narrow />
          <p className="text-h4">{homeIntro.tagline}</p>
          <p className="text-body text-justify">{homeIntro.text}</p>
          <div className="grid w-full grid-cols-2 gap-xs">
            {homeIntro.images.map((image) => (
              <div key={image.src} className="relative aspect-4/3">
                <Image src={image.src} alt={image.alt} fill sizes="25vw" className="object-cover" />
              </div>
            ))}
          </div>
          <LinkButton href={routes.register} className="self-center">
            {homeIntro.button}
          </LinkButton>
        </div>
      </Container>
    </section>
  )
}

export function HomeSponsors(): React.JSX.Element {
  return (
    <section className="bg-surface py-3xl" aria-labelledby="sponsors">
      <Container className="flex flex-col gap-xl">
        <SectionTitle id="sponsors">Our sponsors</SectionTitle>
        <ul className="flex flex-wrap items-center justify-around gap-lg">
          {sponsors.map((sponsor) => (
            <li key={sponsor.src} className="size-sponsor relative">
              <Image src={sponsor.src} alt={sponsor.alt} fill sizes="10rem" className="object-contain" />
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
        <SectionTitle id="why-offload">Why choose Offload ?</SectionTitle>
        <ul className="grid gap-md lg:grid-cols-3">
          {whyChoose.map((block) => (
            <li
              key={block.title}
              className="bg-white border-thin border-border transition-fast hover:border-accent flex flex-col"
            >
              <div className="aspect-21/9 relative">
                <Image src={block.image} alt="" fill sizes="(min-width: 1025px) 33vw, 100vw" className="object-cover" />
                <span className="text-accent-label bg-accent px-xs py-2xs absolute top-sm left-sm text-surface">
                  {block.badge}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-md p-lg">
                <div className="flex flex-col gap-xs">
                  <h3 className="text-h3">{block.title}</h3>
                  <p className="text-body">{block.text}</p>
                </div>
                <ul className="border-border mt-auto flex flex-col gap-xs border-t pt-md">
                  {block.points.map((point) => (
                    <li key={point} className="flex items-start gap-xs">
                      <span className="bg-success-surface text-success size-icon-lg flex shrink-0 items-center justify-center rounded-full">
                        <Icon icon={Check} size="sm" />
                      </span>
                      <span className="text-label">{point}</span>
                    </li>
                  ))}
                </ul>
                <LinkButton href={routes.register} className="w-full">
                  {block.button}
                </LinkButton>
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
    <section className="py-3xl" aria-labelledby="testimonials">
      <Container className="flex flex-col gap-xl">
        <SectionTitle id="testimonials" bar={false}>
          Testimonials
        </SectionTitle>
        <ul className="grid gap-lg md:grid-cols-3">
          {testimonials.map((t) => (
            <li key={t.name}>
              <figure className="flex h-full flex-col items-center gap-sm text-center">
                <blockquote className="text-h5 italic">{t.quote}</blockquote>
                <figcaption className="mt-auto flex items-center gap-sm">
                  <span className="size-avatar-md relative shrink-0 overflow-hidden rounded-full">
                    <Image src={t.image} alt="" fill sizes="3rem" className="object-cover" />
                  </span>
                  <span className="flex flex-col text-left">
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
    <section className="relative py-4xl" aria-labelledby="benefits">
      <Image src="/images/home/benefits-background.png" alt="" fill sizes="100vw" className="object-cover object-top" />
      <Container className="relative flex flex-col gap-xl">
        <SectionTitle id="benefits">Offload benefits</SectionTitle>
        <div className="max-w-tabs mx-auto w-full">
          <ContentTabs
            label="Benefits by audience"
            variant="stack"
            items={benefits.map((b) => ({
              id: b.id,
              label: b.label,
              content: (
                <div className="bg-surface h-full p-lg">
                  <ul className="text-body flex list-disc flex-col gap-2xs pl-md">
                    {b.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              ),
            }))}
          />
        </div>
      </Container>
    </section>
  )
}

export function HomeLeagues(): React.JSX.Element {
  return (
    <section className="py-4xl" aria-labelledby="leagues">
      <Container className="flex flex-col gap-xl">
        <SectionTitle id="leagues">League table</SectionTitle>
        <ContentTabs
          label="League tables by country"
          variant="pills"
          items={leagueTables.map((table) => ({
            id: table.id,
            label: table.label,
            content: (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <caption className="sr-only">{table.label}</caption>
                  <thead>
                    <tr className="on-dark bg-accent">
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
                    {table.rows.map((row, index) => (
                      <tr key={row.league} className={index % 2 === 0 ? 'bg-surface' : 'bg-white'}>
                        <th scope="row" className="text-body px-sm py-xs text-left align-top">
                          {row.league}
                        </th>
                        <td className="text-body px-sm py-xs align-top">{row.teams}</td>
                        <td className="text-body px-sm py-xs align-top whitespace-nowrap">{row.dates}</td>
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
