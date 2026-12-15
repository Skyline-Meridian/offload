import type { Metadata } from 'next'

import {
  HomeBenefits,
  HomeHero,
  HomeIntro,
  HomeLeagues,
  HomeSponsors,
  HomeTestimonials,
  HomeWhyChoose,
} from '@/components/content/home-sections'

export const metadata: Metadata = {
  title: { absolute: "Offload | Women's rugby recruitment" },
  description:
    'Offload is where female rugby players take control of their career. Build a free profile, and connect with clubs, unions, colleges, universities and brands. No agent. No politics. Just your game.',
  alternates: { canonical: '/' },
}

export default function HomePage(): React.JSX.Element {
  return (
    <main>
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Offload',
          url: process.env.APP_URL,
          description:
            'A platform that connects women’s rugby players with clubs, unions, colleges, universities and brands.',
          founder: { '@type': 'Person', name: 'Ella Amory' },
        })}
      </script>
      <HomeHero />
      <HomeIntro />
      <HomeSponsors />
      <HomeWhyChoose />
      <HomeTestimonials />
      <HomeBenefits />
      <HomeLeagues />
    </main>
  )
}
