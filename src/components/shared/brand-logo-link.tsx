import Image from 'next/image'
import Link from 'next/link'

import { PlaceholderImage } from '@/components/ui/placeholder-image'
import { routes } from '@/lib/routes'

type Props = {
  name: string
  logoFileId: string | null
  /** The organisation page. */
  href: string
}

/**
 * A brand as its logo in the original shape (fixed height, the width follows the picture), opening the brand page.
 * The name shows as a tooltip on hover. Put it inside a `ul`.
 */
export function BrandLogoLink({ name, logoFileId, href }: Props): React.JSX.Element {
  return (
    <li>
      <Link
        href={href}
        title={name}
        className="bg-white border-thin border-border transition-fast hover:border-accent flex items-center justify-center p-xs"
      >
        {logoFileId ? (
          <Image
            src={routes.media(logoFileId, 'card')}
            alt={`${name} logo`}
            width={400}
            height={400}
            unoptimized
            className="h-brand-logo max-w-full w-auto"
          />
        ) : (
          <span className="size-brand-logo block">
            <PlaceholderImage />
          </span>
        )}
      </Link>
    </li>
  )
}
