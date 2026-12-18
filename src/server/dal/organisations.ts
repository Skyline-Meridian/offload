import 'server-only'

import type { OrganisationType, Prisma } from '@/generated/prisma/client'
import { ORG_TYPE_LABELS, PAGE_SIZE, type OrgTypeKey } from '@/lib/constants'
import { countryName } from '@/lib/countries'
import { routes } from '@/lib/routes'
import type { OrganisationFilters } from '@/lib/validation/organisation'
import type {
  GroundData,
  OrganisationCardData,
  OrganisationPageData,
  OrganisationPickerOption,
} from '@/lib/view-models/organisations'
import type { MapMarker, MapMarkers } from '@/lib/view-models/map'
import type { PlayerCardData } from '@/lib/view-models/players'
import { db } from '@/server/db'
import { htmlToText } from '@/server/sanitize'
import { contractEndingSoon } from '@/lib/format/age'

const dayOrder = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

function typeLabel(type: OrganisationType, kind: 'COLLEGE' | 'UNIVERSITY' | null): string {
  if (type === 'INSTITUTION') return kind === 'COLLEGE' ? 'College' : 'University'
  return ORG_TYPE_LABELS[type]
}

// ─── Public page ────────────────────────────────────────────────────────

const pageSelect = {
  id: true,
  type: true,
  slug: true,
  name: true,
  description: true,
  logoFileId: true,
  officialEmail: true,
  officialPhone: true,
  registrationNumber: true,
  website: true,
  foundedYear: true,
  addressLine1: true,
  addressLine2: true,
  city: true,
  region: true,
  postcode: true,
  country: true,
  mapAddress: true,
  placeId: true,
  latitude: true,
  longitude: true,
  facebookUrl: true,
  linkedinUrl: true,
  instagramUrl: true,
  xUrl: true,
  youtubeUrl: true,
  trainingGround: true,
  trainingGroundPlaceId: true,
  trainingGroundLine1: true,
  trainingGroundLine2: true,
  trainingGroundCity: true,
  trainingGroundRegion: true,
  trainingGroundPostcode: true,
  trainingGroundCountry: true,
  trainingGroundLatitude: true,
  trainingGroundLongitude: true,
  playingGround: true,
  playingGroundPlaceId: true,
  playingGroundLine1: true,
  playingGroundLine2: true,
  playingGroundCity: true,
  playingGroundRegion: true,
  playingGroundPostcode: true,
  playingGroundCountry: true,
  playingGroundLatitude: true,
  playingGroundLongitude: true,
  previousResults: true,
  level: true,
  institutionKind: true,
  industryOther: true,
  industry: { select: { label: true } },
  members: {
    where: { status: 'ACTIVE' },
    select: { id: true, user: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: 'asc' },
  },
  leagues: { select: { league: { select: { name: true, sortOrder: true } } } },
  coaches: {
    select: { id: true, name: true, jobRole: true, photoFileId: true, startDate: true, endDate: true },
    orderBy: { startDate: 'desc' },
  },
  seasons: { select: { id: true, label: true, startDate: true, endDate: true }, orderBy: { startDate: 'desc' } },
  trainingSessions: { select: { id: true, day: true, startTime: true, endTime: true } },
  pathways: {
    select: {
      id: true,
      institutionText: true,
      institution: { select: { name: true, slug: true, type: true, status: true } },
    },
    orderBy: { sortOrder: 'asc' },
  },
} satisfies Prisma.OrganisationSelect

type PageRow = Prisma.OrganisationGetPayload<{ select: typeof pageSelect }>

/** A ground for the page: the address as typed (or the one-line text of an older record), and where it is. */
function groundView(ground: {
  text: string | null
  placeId: string | null
  lines: (string | null)[]
  latitude: number | null
  longitude: number | null
}): GroundData | null {
  const typed = ground.lines.filter(Boolean).join(', ')
  const text = typed || ground.text
  if (!text) return null
  return { text, placeId: ground.placeId, latitude: ground.latitude, longitude: ground.longitude }
}

function toPageData(row: PageRow): OrganisationPageData {
  const type = row.type as OrgTypeKey
  const socials: [string, string | null][] = [
    ['Facebook', row.facebookUrl],
    ['Instagram', row.instagramUrl],
    ['LinkedIn', row.linkedinUrl],
    ['X', row.xUrl],
    ['YouTube', row.youtubeUrl],
  ]
  const html = row.description ?? ''
  return {
    id: row.id,
    type,
    slug: row.slug,
    name: row.name,
    typeLabel: typeLabel(row.type, row.institutionKind),
    descriptionHtml: html,
    descriptionText: htmlToText(html),
    logoFileId: row.logoFileId,
    officialEmail: row.officialEmail,
    officialPhone: row.officialPhone,
    registrationNumber: row.registrationNumber,
    website: row.website,
    foundedYear: row.foundedYear,
    address: {
      line1: row.addressLine1,
      line2: row.addressLine2,
      city: row.city,
      region: row.region,
      postcode: row.postcode,
      country: row.country,
    },
    mapAddress: row.mapAddress,
    placeId: row.placeId,
    latitude: row.latitude,
    longitude: row.longitude,
    social: socials.filter((s): s is [string, string] => Boolean(s[1])).map(([label, url]) => ({ label, url })),
    trainingGround: groundView({
      text: row.trainingGround,
      placeId: row.trainingGroundPlaceId,
      lines: [
        row.trainingGroundLine1,
        row.trainingGroundLine2,
        row.trainingGroundCity,
        row.trainingGroundRegion,
        row.trainingGroundPostcode,
        countryName(row.trainingGroundCountry),
      ],
      latitude: row.trainingGroundLatitude,
      longitude: row.trainingGroundLongitude,
    }),
    playingGround: groundView({
      text: row.playingGround,
      placeId: row.playingGroundPlaceId,
      lines: [
        row.playingGroundLine1,
        row.playingGroundLine2,
        row.playingGroundCity,
        row.playingGroundRegion,
        row.playingGroundPostcode,
        countryName(row.playingGroundCountry),
      ],
      latitude: row.playingGroundLatitude,
      longitude: row.playingGroundLongitude,
    }),
    previousResults: row.previousResults,
    level: row.level,
    institutionKind: row.institutionKind,
    industry: row.industry
      ? row.industry.label === 'Other' && row.industryOther
        ? row.industryOther
        : row.industry.label
      : null,
    managers: row.members
      .map((m) => ({ id: m.id, name: [m.user.firstName, m.user.lastName].filter(Boolean).join(' ') }))
      .filter((m) => m.name !== ''),
    leagues: [...row.leagues].sort((a, b) => a.league.sortOrder - b.league.sortOrder).map((l) => l.league.name),
    coaches: row.coaches,
    seasons: row.seasons,
    trainingSessions: [...row.trainingSessions].sort(
      (a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day) || a.startTime.localeCompare(b.startTime),
    ),
    pathways: row.pathways.map((p) =>
      p.institution && p.institution.status === 'PUBLISHED'
        ? { id: p.id, text: p.institution.name, href: routes.orgPage(p.institution.type, p.institution.slug) }
        : { id: p.id, text: p.institution?.name ?? p.institutionText ?? '', href: null },
    ),
  }
}

/** Published, not deleted. Staff and managers see their own draft state through the editor instead. */
export async function getPublicOrganisation(type: OrgTypeKey, slug: string): Promise<OrganisationPageData | null> {
  const row = await db.organisation.findFirst({
    where: { type, slug, status: 'PUBLISHED', deletedAt: null },
    select: pageSelect,
  })
  return row ? toPageData(row) : null
}

/** Where an old slug points now. */
export async function findSlugRedirect(type: OrgTypeKey, oldSlug: string): Promise<string | null> {
  const redirect = await db.organisationSlugRedirect.findUnique({
    where: { oldSlug },
    select: { organisationId: true },
  })
  if (!redirect) return null
  const org = await db.organisation.findFirst({
    where: { id: redirect.organisationId, type, status: 'PUBLISHED', deletedAt: null },
    select: { slug: true },
  })
  return org?.slug ?? null
}

export async function listPublishedOrganisationSlugs(): Promise<{ type: OrgTypeKey; slug: string; updatedAt: Date }[]> {
  const rows = await db.organisation.findMany({
    where: { status: 'PUBLISHED', deletedAt: null },
    select: { type: true, slug: true, updatedAt: true },
  })
  return rows.map((r) => ({ type: r.type as OrgTypeKey, slug: r.slug, updatedAt: r.updatedAt }))
}

// ─── Players at an organisation (ORG-9.4) ───────────────────────────────

export async function listPlayersAtOrganisation(
  organisationId: string,
  type: OrgTypeKey,
  limit = 12,
): Promise<PlayerCardData[]> {
  // Clubs, unions and colleges are the players' current organisation; a brand has the players who accepted it.
  const link: Prisma.PlayerProfileWhereInput =
    type === 'CLUB'
      ? { currentClubId: organisationId }
      : type === 'UNION'
        ? { currentUnionId: organisationId }
        : type === 'INSTITUTION'
          ? { currentInstitutionId: organisationId }
          : { brandLinks: { some: { organisationId, status: 'ACCEPTED' } } }
  const today = new Date()
  const rows = await db.playerProfile.findMany({
    where: { ...link, listedAt: { not: null }, isHidden: false, user: { status: 'ACTIVE' } },
    orderBy: [{ listedAt: 'desc' }, { id: 'desc' }],
    take: limit,
    select: {
      id: true,
      heightCm: true,
      weightKg: true,
      contractEndDate: true,
      isRetired: true,
      currentClubText: true,
      user: { select: { firstName: true, lastName: true, profilePictureId: true } },
      primaryPosition: { select: { label: true } },
      currentClub: { select: { name: true, logoFileId: true } },
      countries: { where: { kind: 'ELIGIBLE' }, select: { country: true }, orderBy: { country: 'asc' } },
      qualifications: { select: { qualificationId: true } },
    },
  })
  return rows.map((row) => ({
    id: row.id,
    name: `${row.user.firstName ?? ''} ${row.user.lastName ?? ''}`.trim(),
    pictureFileId: row.user.profilePictureId,
    primaryPosition: row.primaryPosition?.label ?? null,
    clubName: row.currentClub?.name ?? row.currentClubText ?? null,
    clubLogoFileId: row.currentClub?.logoFileId ?? null,
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    eligibleCountries: row.countries.map((c) => c.country),
    hasEqp: row.qualifications.some((q) => q.qualificationId === 'eqp'),
    hasJiff: row.qualifications.some((q) => q.qualificationId === 'jiff'),
    isContractEndingSoon: contractEndingSoon(row.contractEndDate, today),
    isRetired: row.isRetired,
  }))
}

// ─── Directory ──────────────────────────────────────────────────────────

function encodeCursor(sort: string, id: string): string {
  return Buffer.from(JSON.stringify([sort, id])).toString('base64url')
}

function decodeCursor(cursor: string | undefined): { sort: string; id: string } | null {
  if (!cursor) return null
  try {
    const [sort, id] = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as [string, string]
    if (typeof sort !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null
    return { sort, id }
  } catch {
    return null
  }
}

export type OrganisationPage = { organisations: OrganisationCardData[]; nextCursor: string | null; total: number }

/** The directory rules, shared by the list and the map: published, not deleted, and the chosen filters. */
async function directoryWhere(type: OrgTypeKey, filters: OrganisationFilters): Promise<Prisma.OrganisationWhereInput> {
  const and: Prisma.OrganisationWhereInput[] = [{ type, status: 'PUBLISHED', deletedAt: null }]
  if (filters.q) {
    const rows = await db.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Organisation"
      WHERE "type" = ${type}::"OrganisationType"
        AND (immutable_unaccent(lower("name")) % immutable_unaccent(lower(${filters.q}))
          OR immutable_unaccent(lower("name")) LIKE '%' || immutable_unaccent(lower(${filters.q})) || '%')`
    and.push({ id: { in: rows.map((r) => r.id) } })
  }
  if (filters.country) and.push({ country: filters.country })
  if (filters.leagues.length) and.push({ leagues: { some: { leagueId: { in: filters.leagues } } } })
  if (filters.institutionKind) and.push({ institutionKind: filters.institutionKind })
  if (filters.industry) and.push({ industryId: filters.industry })
  if (filters.hasOffer) and.push({ offers: { some: { status: 'PUBLISHED', expiresAt: { gt: new Date() } } } })
  return { AND: and }
}

/** Every organisation of the directory that has a position, for the map tab. Those without one are only counted. */
export async function listOrganisationMarkers(type: OrgTypeKey, filters: OrganisationFilters): Promise<MapMarkers> {
  const where = await directoryWhere(type, filters)
  const rows = await db.organisation.findMany({
    where,
    select: {
      id: true,
      type: true,
      slug: true,
      name: true,
      city: true,
      country: true,
      latitude: true,
      longitude: true,
      logoFileId: true,
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: 1000,
  })
  const markers: MapMarker[] = []
  for (const r of rows) {
    if (r.latitude === null || r.longitude === null) continue
    markers.push({
      id: r.id,
      title: r.name,
      subtitle: [r.city, countryName(r.country)].filter(Boolean).join(', ') || null,
      href: routes.orgPage(r.type as OrgTypeKey, r.slug),
      lat: r.latitude,
      lng: r.longitude,
      logoFileId: r.logoFileId,
    })
  }
  return { markers, withoutLocation: rows.length - markers.length }
}

export async function searchOrganisations(
  type: OrgTypeKey,
  filters: OrganisationFilters,
  cursor?: string,
): Promise<OrganisationPage> {
  const where = await directoryWhere(type, filters)
  const byName = filters.sort === 'name'
  const position = decodeCursor(cursor)
  const cursorWhere: Prisma.OrganisationWhereInput | undefined = position
    ? byName
      ? { OR: [{ name: { gt: position.sort } }, { name: position.sort, id: { gt: position.id } }] }
      : {
          OR: [
            { createdAt: { lt: new Date(position.sort) } },
            { createdAt: new Date(position.sort), id: { lt: position.id } },
          ],
        }
    : undefined

  const [rows, total] = await Promise.all([
    db.organisation.findMany({
      where: cursorWhere ? { AND: [where, cursorWhere] } : where,
      orderBy: byName ? [{ name: 'asc' }, { id: 'asc' }] : [{ createdAt: 'desc' }, { id: 'desc' }],
      take: PAGE_SIZE + 1,
      select: {
        id: true,
        type: true,
        slug: true,
        name: true,
        logoFileId: true,
        city: true,
        country: true,
        institutionKind: true,
        createdAt: true,
      },
    }),
    cursor ? Promise.resolve(-1) : db.organisation.count({ where }),
  ])
  const hasMore = rows.length > PAGE_SIZE
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows
  const last = page.at(-1)
  return {
    organisations: page.map((r) => ({
      id: r.id,
      type: r.type as OrgTypeKey,
      slug: r.slug,
      name: r.name,
      logoFileId: r.logoFileId,
      typeLabel: typeLabel(r.type, r.institutionKind),
      city: r.city,
      country: r.country,
    })),
    nextCursor: hasMore && last ? encodeCursor(byName ? last.name : last.createdAt.toISOString(), last.id) : null,
    total,
  }
}

/** Up to 10 published organisations of a type, for the "current club" style pickers. */
export async function searchOrganisationsForPicker(type: OrgTypeKey, q: string): Promise<OrganisationPickerOption[]> {
  const text = q.trim().slice(0, 100)
  if (text.length < 2) return []
  const rows = await db.$queryRaw<OrganisationPickerOption[]>`
    SELECT "id", "name", "city" FROM "Organisation"
    WHERE "type" = ${type}::"OrganisationType" AND "status" = 'PUBLISHED' AND "deletedAt" IS NULL
      AND immutable_unaccent(lower("name")) LIKE '%' || immutable_unaccent(lower(${text})) || '%'
    ORDER BY "name" LIMIT 10`
  return rows
}

/** Every published organisation of a type, by name, for the "claim an organisation" dropdown. */
export async function listOrganisationsForPicker(type: OrgTypeKey): Promise<OrganisationPickerOption[]> {
  return db.organisation.findMany({
    where: { type: type as OrganisationType, status: 'PUBLISHED', deletedAt: null },
    select: { id: true, name: true, city: true },
    orderBy: { name: 'asc' },
    take: 2000,
  })
}

// ─── Editor ─────────────────────────────────────────────────────────────

export async function getOwnOrganisation(organisationId: string) {
  return db.organisation.findFirst({
    where: { id: organisationId, deletedAt: null },
    include: {
      leagues: true,
      coaches: { orderBy: { startDate: 'desc' } },
      seasons: { orderBy: { startDate: 'desc' } },
      trainingSessions: true,
      pathways: { include: { institution: { select: { name: true } } }, orderBy: { sortOrder: 'asc' } },
      changeRequests: { where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' }, take: 1 },
      members: {
        where: { status: 'ACTIVE' },
        select: { userId: true, user: { select: { firstName: true, lastName: true } } },
      },
    },
  })
}

export type OwnOrganisation = NonNullable<Awaited<ReturnType<typeof getOwnOrganisation>>>

/** The manager's own details, as strings ready for the identity form. */
export async function getManagerIdentity(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      firstName: true,
      lastName: true,
      dateOfBirth: true,
      nationalities: true,
      personalPhone: true,
      bio: true,
      profilePictureId: true,
      documentStatus: true,
      isEmailVerified: true,
    },
  })
  return user
}

export async function getOrganisationReferenceData() {
  const [leagues, industries, countries] = await Promise.all([
    db.league.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    db.industry.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, label: true },
    }),
    db.country.findMany({ orderBy: { name: 'asc' }, select: { code: true, name: true } }),
  ])
  return { leagues, industries, countries }
}
