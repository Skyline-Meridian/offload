'use client'

import Link from 'next/link'

import { removeLink } from '@/actions/brand-link'
import { LinkActionForm } from '@/components/brands/link-action-form'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Badge } from '@/components/ui/badge'
import { routes } from '@/lib/routes'
import type { BrandLinkRow } from '@/lib/view-models/brand-links'

/** The players of a brand: the ones who accepted and the ones who have not answered yet, each with a Remove button. */
export function BrandPlayers({ rows }: { rows: BrandLinkRow[] }): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map((row) => (
        <li
          key={row.playerId}
          className="bg-white border-thin border-border flex flex-col gap-sm p-sm md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-center gap-sm">
            <UserAvatar fileId={row.pictureFileId} name={row.name} />
            <div className="flex flex-col gap-2xs">
              <Link href={routes.player(row.playerId)} className="text-h5">
                {row.name}
              </Link>
              {row.primaryPosition ? <span className="text-body">{row.primaryPosition}</span> : null}
              <Badge variant={row.isAccepted ? 'success' : 'warning'} className="self-start">
                {row.isAccepted ? 'Accepted' : 'Waiting for the player'}
              </Badge>
            </div>
          </div>
          <LinkActionForm
            action={removeLink}
            fields={{ playerId: row.playerId }}
            label={row.isAccepted ? 'Remove' : 'Cancel request'}
          />
        </li>
      ))}
    </ul>
  )
}
