import { Quote } from 'lucide-react'
import Image from 'next/image'

import { Icon } from '@/components/ui/icon'

type Props = {
  quote: string
  name: string
  role: string
  /** Photo of the person. Decoration next to their name, so it has no alt text. */
  image: string
}

/** One testimonial: the quote, then who said it. The author line sits at the bottom, so cards of different lengths line up. */
export function TestimonialCard({ quote, name, role, image }: Props): React.JSX.Element {
  return (
    <figure className="bg-white border-thin border-border flex h-full flex-col gap-md p-lg">
      <span className="bg-accent-surface text-accent size-avatar-sm flex items-center justify-center rounded-full">
        <Icon icon={Quote} size="md" />
      </span>
      <blockquote className="text-body">{quote}</blockquote>
      <figcaption className="border-border mt-auto flex items-center gap-sm border-t pt-md">
        <span className="size-avatar-md relative shrink-0 overflow-hidden rounded-full">
          <Image src={image} alt="" fill sizes="3rem" className="object-cover" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-h5">{name}</span>
          <span className="text-hint">{role}</span>
        </span>
      </figcaption>
    </figure>
  )
}
