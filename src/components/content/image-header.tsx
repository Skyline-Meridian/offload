import Image from 'next/image'

import { Container } from '@/components/layout/container'

type Props = {
  title: string
  eyebrow?: string
  image: string
  children?: React.ReactNode
}

/** A page header on a photo with a dark overlay, as on the WordPress About and Contact pages. The photo is decoration, so it has no alt text. */
export function ImageHeader({ title, eyebrow, image, children }: Props): React.JSX.Element {
  return (
    <header className="on-dark bg-heading relative overflow-hidden py-4xl">
      <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
      <div className="bg-overlay fill-parent" aria-hidden="true" />
      <Container className="relative flex flex-col gap-xs">
        {eyebrow ? <p className="text-eyebrow">{eyebrow}</p> : null}
        <h1 className="text-h2">{title}</h1>
        {children ? <div className="text-body max-w-narrow">{children}</div> : null}
      </Container>
    </header>
  )
}
