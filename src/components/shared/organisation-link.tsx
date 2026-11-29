import Link from 'next/link'

import { OrganisationLogo } from '@/components/shared/organisation-logo'

type Props = {
  name: string
  /** A small text above the name, such as "Club". */
  kind: string
  logoFileId: string | null
  /** The organisation page. Without it (a name typed by the player) the name is shown but is not a link. */
  href: string | null
}

/** An organisation as its logo with the name below, opening the organisation page. */
export function OrganisationLink({ name, kind, logoFileId, href }: Props): React.JSX.Element {
  const content = (
    <>
      <OrganisationLogo fileId={logoFileId} name={name} className="border-thin border-border size-avatar-lg" />
      <span className="flex flex-col gap-2xs">
        <span className="text-hint">{kind}</span>
        <span className="text-label">{name}</span>
      </span>
    </>
  )
  const classes = 'flex flex-col items-center gap-xs text-center'
  return (
    <li>
      {href ? (
        <Link href={href} className={`${classes} hover:text-accent hover:no-underline`}>
          {content}
        </Link>
      ) : (
        <div className={classes}>{content}</div>
      )}
    </li>
  )
}
