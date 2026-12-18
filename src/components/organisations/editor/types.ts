import type { OrgTypeKey } from '@/lib/constants'

/** An address in the editor: the lines as typed, the one-line text for the map, and where it is on the map. */
export type AddressData = {
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  postcode: string
  country: string
  mapAddress: string
  placeId: string
  latitude: number | null
  longitude: number | null
}

export type OrganisationEditorData = {
  id: string
  type: OrgTypeKey
  slug: string
  status: string
  statusReason: string
  name: string
  logoFileId: string
  officialEmail: string
  officialPhone: string
  website: string
  foundedYear: string
  description: string
  address: AddressData
  registrationNumber: string
  trainingGround: AddressData
  playingGround: AddressData
  previousResults: string
  level: string
  leagueIds: string[]
  institutionKind: string
  industryId: string
  industryOther: string
  social: Record<'facebookUrl' | 'instagramUrl' | 'linkedinUrl' | 'xUrl' | 'youtubeUrl', string>
  documentFileId: string
  coaches: { id: string; name: string; jobRole: string; startDate: string; endDate: string; photoFileId: string }[]
  seasons: { id: string; label: string; startDate: string; endDate: string }[]
  sessions: { id: string; day: string; startTime: string; endTime: string }[]
  pathways: { id: string; institutionId: string; institutionText: string; institutionName: string }[]
  pendingChanges: { label: string; value: string }[]
  otherManagers: string[]
  canResubmit: boolean
}

export type OrganisationEditorReference = {
  countries: { value: string; label: string }[]
  leagues: { value: string; label: string }[]
  industries: { value: string; label: string }[]
}
