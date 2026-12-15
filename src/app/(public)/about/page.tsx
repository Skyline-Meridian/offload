import type { Metadata } from 'next'
import Image from 'next/image'

import { TitleBar } from '@/components/content/section-title'
import { Container } from '@/components/layout/container'
import { DirectoryHeader } from '@/components/layout/directory-header'
import { about } from '@/content/about'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Offload was founded by Ella Amory to open up opportunities in women’s rugby for players, clubs, universities and unions.',
}

export default function AboutPage(): React.JSX.Element {
  return (
    <main>
      <DirectoryHeader title="About Us" image="/images/about/header.jpg" />
      <section className="py-4xl" aria-labelledby="welcome">
        <Container className="grid gap-xl px-xl lg:grid-cols-2 lg:gap-3xl">
          <div className="relative aspect-3/4 lg:aspect-auto">
            <Image
              src="/images/about/welcome.jpg"
              alt="Ella Amory, founder of Offload"
              fill
              sizes="(min-width: 1025px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col items-start gap-sm">
            <p className="text-eyebrow">{about.eyebrow}</p>
            <h2 id="welcome" className="text-title">
              {about.title}
            </h2>
            <TitleBar narrow />
            {about.paragraphs.map((text) => (
              <p key={text} className="text-body text-justify">
                {text}
              </p>
            ))}
            <div className="flex w-full items-center gap-xs">
              <div className="relative h-gallery flex-4">
                <Image
                  src="/images/about/team-2.jpg"
                  alt="Offload players and staff together"
                  fill
                  sizes="(min-width: 1025px) 25vw, 60vw"
                  className="object-cover"
                />
              </div>
              <div className="relative h-gallery flex-3">
                <Image
                  src="/images/about/team.jpg"
                  alt="A women’s rugby team"
                  fill
                  sizes="(min-width: 1025px) 20vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>
      <section className="bg-surface pt-2xl" aria-labelledby="vision">
        <Container className="grid gap-2xl px-xl md:grid-cols-2">
          <div className="flex flex-col items-start gap-sm py-3xl">
            <p className="text-eyebrow">{about.vision.eyebrow}</p>
            <h2 id="vision" className="text-h2">
              {about.vision.title}
            </h2>
            <TitleBar narrow />
            {about.vision.paragraphs.map((text) => (
              <p key={text} className="text-body text-justify">
                {text}
              </p>
            ))}
            <p className="text-signature">- {about.vision.signature}</p>
          </div>
          <div className="relative min-h-thread">
            <Image
              src="/images/about/ceo.webp"
              alt={`${about.vision.signature}, founder and CEO of Offload`}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="hidden object-cover object-top md:block"
            />
            <Image
              src="/images/about/ceo-mobile.jpg"
              alt={`${about.vision.signature}, founder and CEO of Offload`}
              fill
              sizes="100vw"
              className="object-cover object-top md:hidden"
            />
          </div>
        </Container>
      </section>
    </main>
  )
}
