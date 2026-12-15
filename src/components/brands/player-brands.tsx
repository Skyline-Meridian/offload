'use client'

import Link from 'next/link'

import { answerBrand, removeLink } from '@/actions/brand-link'
import { LinkActionForm } from '@/components/brands/link-action-form'
import { OrganisationLogo } from '@/components/shared/organisation-logo'
import { Badge } from '@/components/ui/badge'
import { routes } from '@/lib/routes'
import type { PlayerBrandLinkRow } from '@/lib/view-models/brand-links'

/** The brands of a player: requests to accept or decline, and the accepted brands she can remove. */
export function PlayerBrands({ rows }: { rows: PlayerBrandLinkRow[] }): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map((row) => (
        <li
          key={row.organisationId}
          className="bg-white border-thin border-border flex flex-col gap-sm p-sm md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-center gap-sm">
            <OrganisationLogo
              fileId={row.logoFileId}
              name={row.name}
              className="border-thin border-border size-avatar-md"
            />
            <div className="flex flex-col gap-2xs">
              <Link href={routes.orgPage(row.type, row.slug)} className="text-h5">
                {row.name}
              </Link>
              {row.isAccepted ? (
                <Badge variant="success" className="self-start">
                  On your profile
                </Badge>
              ) : (
                <p className="text-body">
                  wants to add you to its players. It will show on your profile when you accept.
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-xs">
            {row.isAccepted ? (
              <LinkActionForm action={removeLink} fields={{ organisationId: row.organisationId }} label="Remove" />
            ) : (
              <>
                <LinkActionForm
                  action={answerBrand}
                  fields={{ organisationId: row.organisationId, decision: 'accept' }}
                  label="Accept"
                  variant="primary"
                />
                <LinkActionForm
                  action={answerBrand}
                  fields={{ organisationId: row.organisationId, decision: 'decline' }}
                  label="Decline"
                />
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
