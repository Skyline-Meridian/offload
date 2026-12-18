import Image from 'next/image'

type Props = {
  children: React.ReactNode
}

/**
 * The sign-in page: a photo of the game fills the page and a white card with the form sits on the right, as on the
 * WordPress login page. On a phone the card covers most of the photo.
 */
export function AuthHeroPage({ children }: Props): React.JSX.Element {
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
        <div className="bg-white flex w-full flex-col gap-md p-lg md:p-2xl lg:w-2/5">{children}</div>
      </div>
    </main>
  )
}
