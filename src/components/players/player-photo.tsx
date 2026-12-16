import Image from 'next/image'

import { PlayerBadges, PlayerStatusBanners } from '@/components/players/badges'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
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
  /** The club logo, shown in the top left corner (the directory card). Without it nothing is shown there. */
  clubLogo?: { fileId: string; name: string } | null
  /** Where the EQP and JIFF badges go along the top: the left (profile page) or the right (directory card). */
  badgesAlign?: 'start' | 'end'
  /** Sets the shape of the frame, for example `aspect-square`. */
  className?: string
  priority?: boolean
}

/**
 * A player photo, shared by the directory card and the profile page: aligned to the top so faces are not cut off,
 * the club logo and the EQP and JIFF badges over the top and the contract and retirement banners across the bottom.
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
  clubLogo,
  badgesAlign = 'start',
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
      <span className="absolute top-xs right-xs left-xs flex items-start gap-xs">
        {clubLogo ? (
          <OrganisationLogo
            fileId={clubLogo.fileId}
            name={clubLogo.name}
            variant="avatar"
            className="border-thin border-border p-2xs shrink-0"
          />
        ) : null}
        <PlayerBadges
          hasEqp={hasEqp}
          hasJiff={hasJiff}
          className={badgesAlign === 'end' ? 'ml-auto justify-end' : undefined}
        />
      </span>
      <span className="absolute inset-x-0 bottom-0 block">
        <PlayerStatusBanners isContractEndingSoon={isContractEndingSoon} isRetired={isRetired} />
      </span>
    </span>
  )
}
