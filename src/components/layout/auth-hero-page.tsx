import Image from 'next/image'

import { cn } from '@/lib/cn'

type Props = {
  children: React.ReactNode
  /** `wide` is for forms with several columns or steps, such as the registration. */
  size?: 'default' | 'wide'
}

/**
 * The sign-in page: a photo of the game fills the page and a white card with the form sits on the right, as on the
 * WordPress login page. On a phone the card covers most of the photo.
 */
export function AuthHeroPage({ children, size = 'default' }: Props): React.JSX.Element {
  return (
    <main className="bg-surface relative flex min-h-hero items-center overflow-hidden py-4xl">
      <Image
        src="/images/login-bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-left-top lg:object-right-top"
      />
      <div className="max-w-auth px-xs relative mx-auto flex w-full justify-end">
        <div
          className={cn(
            'bg-white flex w-full flex-col gap-md p-lg md:p-2xl',
            size === 'wide' ? 'lg:w-3/5' : 'lg:w-2/5',
          )}
        >
          {children}
        </div>
      </div>
    </main>
  )
}
