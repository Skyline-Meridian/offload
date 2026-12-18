import Image from 'next/image'

import { PlaceholderImage } from '@/components/ui/placeholder-image'
import { formatDate } from '@/lib/format/date'
import { routes } from '@/lib/routes'
import type { OrganisationPageData } from '@/lib/view-models/organisations'

type Coach = OrganisationPageData['coaches'][number]

/** A coach: the photo (a placeholder when there is none) on the left, the name, role and years in the job on the right. */
export function CoachCard({ coach }: { coach: Coach }): React.JSX.Element {
  return (
    <li className="bg-white border-thin border-border flex items-stretch">
      <div className="bg-surface relative aspect-square w-2/5 shrink-0">
        {coach.photoFileId ? (
          <Image
            src={routes.media(coach.photoFileId, 'card')}
            alt={coach.name}
            fill
            unoptimized
            sizes="(min-width: 1025px) 15vw, 30vw"
            className="object-cover object-top"
          />
        ) : (
          <PlaceholderImage />
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-2xs p-sm">
        <p className="text-h5">{coach.name}</p>
        <p className="text-eyebrow">{coach.jobRole}</p>
        <p className="text-hint">
          {formatDate(coach.startDate)} to {coach.endDate ? formatDate(coach.endDate) : 'present'}
        </p>
      </div>
    </li>
  )
}
