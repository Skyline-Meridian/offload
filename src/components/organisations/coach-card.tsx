import Image from 'next/image'

import { PlaceholderImage } from '@/components/ui/placeholder-image'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import type { OrganisationPageData } from '@/lib/view-models/organisations'

type Coach = OrganisationPageData['coaches'][number]

/** A coach with the photo (a placeholder when there is none), the role and the years in the job. */
export function CoachCard({ coach }: { coach: Coach }): React.JSX.Element {
  return (
    <li className="bg-white border-thin border-border flex flex-col">
      <div className="bg-surface relative aspect-square">
        {coach.photoFileId ? (
          <Image
            src={routes.media(coach.photoFileId, 'card')}
            alt={coach.name}
            fill
            unoptimized
            sizes="(min-width: 1025px) 20vw, 50vw"
            className="object-cover object-top"
          />
        ) : (
          <PlaceholderImage />
        )}
      </div>
      <div className="flex flex-col gap-2xs p-sm">
        <p className="text-h5">{coach.name}</p>
        <p className="text-eyebrow">{coach.jobRole}</p>
        <p className="text-hint">
          {formatDate(coach.startDate)} to {coach.endDate ? formatDate(coach.endDate) : 'present'}
        </p>
      </div>
    </li>
  )
}
