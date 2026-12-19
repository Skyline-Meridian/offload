import type { AddressData, OrganisationEditorData } from '@/components/organisations/editor/types'
import type { OrgTypeKey } from '@/lib/constants'
import { countryName } from '@/lib/countries'
import { toDateInputValue } from '@/lib/format/date'

type Own = {
  id: string
  type: string
  slug: string
  status: string
  statusReason: string | null
  name: string
  logoFileId: string | null
  officialEmail: string | null
  officialPhone: string | null
  website: string | null
  foundedYear: number | null
  description: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  region: string | null
  postcode: string | null
  country: string | null
  mapAddress: string | null
  placeId: string | null
  latitude: number | null
  longitude: number | null
  registrationNumber: string | null
  trainingGround: string | null
  trainingGroundPlaceId: string | null
  trainingGroundLine1: string | null
  trainingGroundLine2: string | null
  trainingGroundCity: string | null
  trainingGroundRegion: string | null
  trainingGroundPostcode: string | null
  trainingGroundCountry: string | null
  trainingGroundLatitude: number | null
  trainingGroundLongitude: number | null
  playingGround: string | null
  playingGroundPlaceId: string | null
  playingGroundLine1: string | null
  playingGroundLine2: string | null
  playingGroundCity: string | null
  playingGroundRegion: string | null
  playingGroundPostcode: string | null
  playingGroundCountry: string | null
  playingGroundLatitude: number | null
  playingGroundLongitude: number | null
  previousResults: string | null
  level: string | null
  institutionKind: string | null
  industryId: string | null
  industryOther: string | null
  facebookUrl: string | null
  instagramUrl: string | null
  linkedinUrl: string | null
  xUrl: string | null
  youtubeUrl: string | null
  documentFileId: string | null
  leagues: { leagueId: string }[]
  coaches: {
    id: string
    name: string
    jobRole: string
    startDate: Date
    endDate: Date | null
    photoFileId: string | null
  }[]
  seasons: { id: string; label: string; startDate: Date; endDate: Date }[]
  trainingSessions: { id: string; day: string; startTime: string; endTime: string }[]
  pathways: {
    id: string
    institutionId: string | null
    institutionText: string | null
    institution: { name: string } | null
  }[]
  changeRequests: { changes: unknown }[]
  members: { userId: string; user: { firstName: string | null; lastName: string | null } }[]
}

const s = (v: string | null | undefined): string => v ?? ''
const dayOrder = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

const changeLabels: Record<string, string> = {
  name: 'Name',
  country: 'Country',
  registrationNumber: 'Registration number',
  documentFileId: 'Document',
}

export type StoredGround = {
  text: string | null
  placeId: string | null
  line1: string | null
  line2: string | null
  city: string | null
  region: string | null
  postcode: string | null
  country: string | null
  latitude: number | null
  longitude: number | null
}

/**
 * A stored address (a ground, an offer's location, or the organisation itself) as the address form needs it. A ground saved before grounds had a full address has only one line of
 * text: it goes into line 1, and the form looks it up on the map.
 */
export function groundAddress(ground: StoredGround, organisationCountry: string | null): AddressData {
  const typed = Boolean(ground.line1 || ground.line2 || ground.city || ground.postcode)
  return {
    addressLine1: typed ? s(ground.line1) : s(ground.text),
    addressLine2: s(ground.line2),
    city: s(ground.city),
    region: s(ground.region),
    postcode: s(ground.postcode),
    country: s(ground.country) || s(organisationCountry),
    mapAddress: s(ground.text),
    placeId: s(ground.placeId),
    latitude: ground.latitude,
    longitude: ground.longitude,
  }
}

export function toOrganisationEditorData(org: Own, viewerUserId: string): OrganisationEditorData {
  const pending = (org.changeRequests[0]?.changes ?? {}) as Record<string, unknown>
  return {
    id: org.id,
    type: org.type as OrgTypeKey,
    slug: org.slug,
    status: org.status,
    statusReason: s(org.statusReason),
    name: org.name,
    logoFileId: s(org.logoFileId),
    officialEmail: s(org.officialEmail),
    officialPhone: s(org.officialPhone),
    website: s(org.website),
    foundedYear: org.foundedYear?.toString() ?? '',
    description: s(org.description),
    address: {
      addressLine1: s(org.addressLine1),
      addressLine2: s(org.addressLine2),
      city: s(org.city),
      region: s(org.region),
      postcode: s(org.postcode),
      country: s(org.country),
      mapAddress: s(org.mapAddress),
      placeId: s(org.placeId),
      latitude: org.latitude,
      longitude: org.longitude,
    },
    registrationNumber: s(org.registrationNumber),
    trainingGround: groundAddress(
      {
        text: org.trainingGround,
        placeId: org.trainingGroundPlaceId,
        line1: org.trainingGroundLine1,
        line2: org.trainingGroundLine2,
        city: org.trainingGroundCity,
        region: org.trainingGroundRegion,
        postcode: org.trainingGroundPostcode,
        country: org.trainingGroundCountry,
        latitude: org.trainingGroundLatitude,
        longitude: org.trainingGroundLongitude,
      },
      org.country,
    ),
    playingGround: groundAddress(
      {
        text: org.playingGround,
        placeId: org.playingGroundPlaceId,
        line1: org.playingGroundLine1,
        line2: org.playingGroundLine2,
        city: org.playingGroundCity,
        region: org.playingGroundRegion,
        postcode: org.playingGroundPostcode,
        country: org.playingGroundCountry,
        latitude: org.playingGroundLatitude,
        longitude: org.playingGroundLongitude,
      },
      org.country,
    ),
    previousResults: s(org.previousResults),
    level: s(org.level),
    leagueIds: org.leagues.map((l) => l.leagueId),
    institutionKind: s(org.institutionKind),
    industryId: s(org.industryId),
    industryOther: s(org.industryOther),
    social: {
      facebookUrl: s(org.facebookUrl),
      instagramUrl: s(org.instagramUrl),
      linkedinUrl: s(org.linkedinUrl),
      xUrl: s(org.xUrl),
      youtubeUrl: s(org.youtubeUrl),
    },
    documentFileId: s(org.documentFileId),
    coaches: org.coaches.map((c) => ({
      id: c.id,
      name: c.name,
      jobRole: c.jobRole,
      startDate: toDateInputValue(c.startDate),
      endDate: toDateInputValue(c.endDate),
      photoFileId: s(c.photoFileId),
    })),
    seasons: org.seasons.map((x) => ({
      id: x.id,
      label: x.label,
      startDate: toDateInputValue(x.startDate),
      endDate: toDateInputValue(x.endDate),
    })),
    sessions: [...org.trainingSessions]
      .sort((a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day) || a.startTime.localeCompare(b.startTime))
      .map((x) => ({ id: x.id, day: x.day, startTime: x.startTime, endTime: x.endTime })),
    pathways: org.pathways.map((p) => ({
      id: p.id,
      institutionId: s(p.institutionId),
      institutionText: s(p.institutionText),
      institutionName: s(p.institution?.name),
    })),
    pendingChanges: Object.entries(pending).map(([key, value]) => ({
      label: changeLabels[key] ?? key,
      value:
        key === 'documentFileId'
          ? 'New document'
          : key === 'country'
            ? countryName(String(value ?? ''))
            : String(value ?? ''),
    })),
    otherManagers: org.members
      .filter((m) => m.userId !== viewerUserId)
      .map((m) => `${m.user.firstName ?? ''} ${m.user.lastName ?? ''}`.trim()),
    canResubmit: org.status === 'REJECTED',
  }
}
