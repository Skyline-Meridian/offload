import Image from 'next/image'

import { PlaceholderImage } from '@/components/ui/placeholder-image'
import { cn } from '@/lib/cn'
import { routes } from '@/lib/routes'

type Props = {
  fileId: string | null
  name: string
  /** `avatar` is small (3rem), `card` medium (6rem), `large` big (16rem, for the offer page). */
  variant?: 'avatar' | 'card' | 'large'
  className?: string
}

const sizeClasses = { avatar: 'size-avatar-md', card: 'size-avatar-lg', large: 'size-avatar-xl' } as const

export function OrganisationLogo({ fileId, name, variant = 'card', className }: Props): React.JSX.Element {
  const dimension = variant === 'avatar' ? 128 : 400
  return (
    <span className={cn('relative inline-block overflow-hidden bg-white', sizeClasses[variant], className)}>
      {fileId ? (
        <Image
          src={routes.media(fileId, variant === 'avatar' ? 'avatar' : 'card')}
          alt={`${name} logo`}
          width={dimension}
          height={dimension}
          unoptimized
          className="size-full object-contain"
        />
      ) : (
        <PlaceholderImage />
      )}
    </span>
  )
}
