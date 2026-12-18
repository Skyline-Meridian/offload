import { DetailsSection } from '@/components/organisations/editor/details-section'
import {
  CoachesSection,
  PathwaysSection,
  SeasonsSection,
  TrainingSection,
} from '@/components/organisations/editor/list-sections'
import { StatusPanel } from '@/components/organisations/editor/status-panel'
import type { OrganisationEditorData, OrganisationEditorReference } from '@/components/organisations/editor/types'

/** The details in a wide column on the left. The status and the lists (coaches, seasons, training days, pathways) in a sidebar on the right. */
export function OrganisationEditor({
  data,
  reference,
}: {
  data: OrganisationEditorData
  reference: OrganisationEditorReference
}): React.JSX.Element {
  const sports = data.type !== 'BRAND'
  return (
    <div className="grid items-start gap-lg lg:grid-cols-3">
      <div className="flex flex-col gap-lg lg:col-span-2">
        <DetailsSection data={data} reference={reference} />
      </div>
      <div className="flex flex-col gap-lg lg:col-span-1">
        <StatusPanel data={data} />
        {sports ? <CoachesSection items={data.coaches} /> : null}
        {sports ? <SeasonsSection items={data.seasons} /> : null}
        {sports ? <TrainingSection items={data.sessions} /> : null}
        {data.type === 'CLUB' ? <PathwaysSection items={data.pathways} /> : null}
      </div>
    </div>
  )
}
