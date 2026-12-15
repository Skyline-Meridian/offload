import { ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container } from '@/components/layout/container'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'

type Props = {
  title: string
  image: string
  /** Which part of the photo stays in view: the middle, or the top for photos with the face high up. */
  focus?: 'center' | 'top' | 'bottom'
}

const positions = {
  center: 'object-cover',
  top: 'object-cover object-top',
  bottom: 'object-cover object-bottom',
} as const

/** The header of a listing page, as on the WordPress archives: a photo, the title in the middle and a breadcrumb. */
export function DirectoryHeader({ title, image, focus = 'center' }: Props): React.JSX.Element {
  return (
    <header className="on-dark bg-heading relative overflow-hidden py-4xl">
      <Image src={image} alt="" fill priority sizes="100vw" className={positions[focus]} />
      <div className="bg-overlay fill-parent" aria-hidden="true" />
      <Container className="relative flex flex-col items-center gap-xs text-center">
        <h1 className="text-h2">{title}</h1>
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2xs">
            <li>
              <Link href={routes.home} className="text-body hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <Icon icon={ChevronRight} size="sm" />
            </li>
            <li aria-current="page" className="text-body">
              {title}
            </li>
          </ol>
        </nav>
      </Container>
    </header>
  )
}
