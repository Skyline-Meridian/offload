import type { Metadata } from 'next'
import Image from 'next/image'

import { ImageHeader } from '@/components/content/image-header'
import { Container } from '@/components/layout/container'
import { about } from '@/content/about'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Offload was founded by Ella Amory to open up opportunities in women’s rugby for players, clubs, universities and unions.',
}

export default function AboutPage(): React.JSX.Element {
  return (
    <main>
      <ImageHeader title={about.title} eyebrow={about.eyebrow} image="/images/about/header.jpg" />
      <Container className="grid gap-xl py-3xl md:grid-cols-2">
        <div className="flex flex-col gap-sm">
          {about.paragraphs.map((text) => (
            <p key={text} className="text-body">
              {text}
            </p>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-sm">
          <div className="relative aspect-square">
            <Image
              src="/images/about/team-2.jpg"
              alt="Offload players and staff together"
              fill
              sizes="25vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-square">
            <Image src="/images/about/team.jpg" alt="A women’s rugby team" fill sizes="25vw" className="object-cover" />
          </div>
        </div>
      </Container>
      <section className="bg-surface py-3xl" aria-labelledby="vision">
        <Container className="grid gap-xl md:grid-cols-2">
          <div className="flex flex-col gap-sm">
            <p className="text-eyebrow">{about.vision.eyebrow}</p>
            <h2 id="vision" className="text-h2">
              {about.vision.title}
            </h2>
            {about.vision.paragraphs.map((text) => (
              <p key={text} className="text-body">
                {text}
              </p>
            ))}
            <p className="text-h5">- {about.vision.signature}</p>
          </div>
          <div className="relative min-h-thread">
            <Image
              src="/images/about/ceo.webp"
              alt={`${about.vision.signature}, founder and CEO of Offload`}
              fill
              sizes="50vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>
    </main>
  )
}
