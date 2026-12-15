import Image from 'next/image'

import { PlayerBadges, PlayerStatusBanners } from '@/components/players/badges'
import { PlaceholderImage } from '@/components/ui/placeholder-image'
import { cn } from '@/lib/cn'
import { routes } from '@/lib/routes'

type Props = {
  pictureFileId: string | null
  alt: string
  /** The stored size of the photo: a square `card` or the larger `header`. */
  variant: 'card' | 'header'
  sizes: string
  hasEqp: boolean
  hasJiff: boolean
  isContractEndingSoon: boolean
  isRetired: boolean
  /** Sets the shape of the frame, for example `aspect-square`. */
  className?: string
  priority?: boolean
}

/**
 * A player photo, shared by the directory card and the profile page: aligned to the top so faces are not cut off,
 * the EQP and JIFF badges over the top and the contract and retirement banners across the bottom.
 */
export function PlayerPhoto({
  pictureFileId,
  alt,
  variant,
  sizes,
  hasEqp,
  hasJiff,
  isContractEndingSoon,
  isRetired,
  className,
  priority,
}: Props): React.JSX.Element {
  return (
    <span className={cn('bg-surface relative block overflow-hidden', className)}>
      {pictureFileId ? (
        <Image
          src={routes.media(pictureFileId, variant)}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className="object-cover object-top"
        />
      ) : (
        <PlaceholderImage />
      )}
      <span className="absolute top-xs right-xs left-xs block">
        <PlayerBadges hasEqp={hasEqp} hasJiff={hasJiff} />
      </span>
      <span className="absolute inset-x-0 bottom-0 block">
        <PlayerStatusBanners isContractEndingSoon={isContractEndingSoon} isRetired={isRetired} />
      </span>
    </span>
  )
}
