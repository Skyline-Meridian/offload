import 'server-only'

import type { z } from 'zod'

import type { OrganisationType } from '@/generated/prisma/client'
import { DomainError } from '@/lib/errors'
import { isCoordinate } from '@/lib/locate'
import type { OrgTypeKey } from '@/lib/constants'
import type {
  coachSchema,
  organisationSchema,
  pathwaySchema,
  seasonSchema,
  trainingSessionSchema,
} from '@/lib/validation/organisation'
import { audit } from '@/server/audit'
import { db, type Tx } from '@/server/db'
import { placeCoordinates, placeExists, type Coordinates } from '@/server/integrations/places'
import { notifyStaffPending } from '@/server/services/staff/notify'
import { DESCRIPTION_MAX_CHARS, htmlToText, sanitizeDescription } from '@/server/sanitize'

/** Name, country, registration number and document change only after staff approve (03 section 8). */
const REVIEWED_FIELDS = ['name', 'country', 'registrationNumber', 'documentFileId'] as const

type OrganisationInput = Record<string, unknown> & { name: string; country: string; description: string }

async function assertPlace(placeId: unknown, previous: string | null): Promise<void> {
  if (typeof placeId !== 'string' || placeId === '' || placeId === previous) return
  if (!(await placeExists(placeId)))
    throw new DomainError('bad-place', "We couldn't find this place. Pick it again from the list.")
}

async function assertOwnFile(
  tx: Tx,
  fileId: unknown,
  userId: string,
  purpose: 'ORGANISATION_LOGO' | 'COACH_IMAGE' | 'ORGANISATION_DOCUMENT',
): Promise<void> {
  if (typeof fileId !== 'string' || fileId === '') return
  const file = await tx.file.findUnique({
    where: { id: fileId },
    select: { ownerId: true, purpose: true, status: true },
  })
  if (!file || file.purpose !== purpose || file.status !== 'READY')
    throw new DomainError('bad-file', 'This file cannot be used. Upload it again.')
  // Another manager of the same organisation may have uploaded it; the file must at least belong to a manager.
  if (file.ownerId !== userId) {
    const sameOrg = await tx.organisationMember.findFirst({
      where: {
        userId: file.ownerId ?? '',
        status: 'ACTIVE',
        organisation: { members: { some: { userId, status: 'ACTIVE' } } },
      },
      select: { id: true },
    })
    if (!sameOrg) throw new DomainError('bad-file', 'This file cannot be used. Upload it again.')
  }
}

type LocationFields = {
  placeId: string
  latitude: string
  longitude: string
  /** The address fields of which at least one means "there is an address". */
  lines: readonly string[]
}

/**
 * The position of one address of the form. The form sends the position it checked on the map (a found address, or a
 * pin the person placed); without one, the position of the place id is used. An address with no position is refused,
 * and no address means no position.
 */
async function resolveLocation(
  data: OrganisationInput,
  fields: LocationFields,
  stored: { placeId: string | null; latitude: number | null; longitude: number | null },
  what: string,
): Promise<Coordinates | null> {
  const hasAddress = fields.lines.some((name) => {
    const v = data[name]
    return typeof v === 'string' && v !== ''
  })
  if (!hasAddress) return null
  await assertPlace(data[fields.placeId], stored.placeId)
  const placeId =
    typeof data[fields.placeId] === 'string' && data[fields.placeId] !== '' ? String(data[fields.placeId]) : null
  const latitude = data[fields.latitude]
  const longitude = data[fields.longitude]
  const coordinates: Coordinates | null = isCoordinate(latitude, longitude)
    ? { latitude: latitude as number, longitude: longitude as number }
    : placeId
      ? placeId === stored.placeId && stored.latitude !== null && stored.longitude !== null
        ? { latitude: stored.latitude, longitude: stored.longitude }
        : await placeCoordinates(placeId)
      : null
  if (!coordinates)
    throw new DomainError(
      'no-location',
      `The ${what} must be on the map before saving. Wait for it to be found, or place the pin.`,
    )
  return coordinates
}

/** Saves the main organisation form. Returns true when some changes wait for review. */
export async function updateOrganisation(
  userId: string,
  organisationId: string,
  type: OrgTypeKey,
  input: z.output<ReturnType<typeof organisationSchema>>,
  /** Staff edits apply at once, whatever the status, and are audited with the names of the changed fields (ADM-8.2). */
  options: { asStaff?: boolean } = {},
): Promise<{ pendingReview: boolean }> {
  const data = input as OrganisationInput
  const html = sanitizeDescription(data.description)
  if (htmlToText(html).length > DESCRIPTION_MAX_CHARS) {
    throw new DomainError('too-long', `The description can have at most ${DESCRIPTION_MAX_CHARS} characters.`)
  }

  return db.$transaction(async (tx) => {
    const current = await tx.organisation.findUnique({ where: { id: organisationId } })
    if (!current || current.type !== (type as OrganisationType))
      throw new DomainError('not-found', 'Organisation not found.')

    const coordinates = await resolveLocation(
      data,
      { placeId: 'placeId', latitude: 'latitude', longitude: 'longitude', lines: ['addressLine1', 'city', 'postcode'] },
      current,
      'address',
    )
    const training = await resolveLocation(
      data,
      {
        placeId: 'trainingGroundPlaceId',
        latitude: 'trainingGroundLatitude',
        longitude: 'trainingGroundLongitude',
        lines: ['trainingGroundLine1', 'trainingGroundCity', 'trainingGroundPostcode'],
      },
      {
        placeId: current.trainingGroundPlaceId,
        latitude: current.trainingGroundLatitude,
        longitude: current.trainingGroundLongitude,
      },
      'training ground address',
    )
    const playing = await resolveLocation(
      data,
      {
        placeId: 'playingGroundPlaceId',
        latitude: 'playingGroundLatitude',
        longitude: 'playingGroundLongitude',
        lines: ['playingGroundLine1', 'playingGroundCity', 'playingGroundPostcode'],
      },
      {
        placeId: current.playingGroundPlaceId,
        latitude: current.playingGroundLatitude,
        longitude: current.playingGroundLongitude,
      },
      'playing ground address',
    )
    // A file that is already on the organisation stays valid even when its uploader has left.
    if (data.logoFileId !== current.logoFileId) await assertOwnFile(tx, data.logoFileId, userId, 'ORGANISATION_LOGO')
    if (data.documentFileId !== current.documentFileId)
      await assertOwnFile(tx, data.documentFileId, userId, 'ORGANISATION_DOCUMENT')

    const published = !options.asStaff && current.status === 'PUBLISHED'
    const reviewed: Record<string, unknown> = {}
    const incoming: Record<string, unknown> = {
      name: data.name,
      country: data.country,
      registrationNumber: data.registrationNumber ?? null,
      documentFileId: data.documentFileId ?? null,
    }
    if (published) {
      for (const field of REVIEWED_FIELDS) {
        if (field === 'registrationNumber' && !('registrationNumber' in data)) continue
        const before = (current as Record<string, unknown>)[field] ?? null
        if (incoming[field] !== before && incoming[field] !== undefined) reviewed[field] = incoming[field]
      }
    }

    const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)
    const next = {
      ...(published
        ? {}
        : {
            name: data.name,
            country: data.country,
            registrationNumber: str(data.registrationNumber),
            documentFileId: str(data.documentFileId),
          }),
      description: html || null,
      logoFileId: str(data.logoFileId),
      officialEmail: str(data.officialEmail),
      officialPhone: str(data.officialPhone),
      website: str(data.website),
      foundedYear: typeof data.foundedYear === 'number' ? data.foundedYear : null,
      addressLine1: str(data.addressLine1),
      addressLine2: str(data.addressLine2),
      city: str(data.city),
      region: str(data.region),
      postcode: str(data.postcode),
      mapAddress: str(data.mapAddress),
      placeId: str(data.placeId),
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      facebookUrl: str(data.facebookUrl),
      instagramUrl: str(data.instagramUrl),
      linkedinUrl: str(data.linkedinUrl),
      xUrl: str(data.xUrl),
      youtubeUrl: str(data.youtubeUrl),
      trainingGround: training ? str(data.trainingGround) : null,
      trainingGroundPlaceId: training ? str(data.trainingGroundPlaceId) : null,
      trainingGroundLine1: str(data.trainingGroundLine1),
      trainingGroundLine2: str(data.trainingGroundLine2),
      trainingGroundCity: str(data.trainingGroundCity),
      trainingGroundRegion: str(data.trainingGroundRegion),
      trainingGroundPostcode: str(data.trainingGroundPostcode),
      trainingGroundCountry: training ? str(data.trainingGroundCountry) : null,
      trainingGroundLatitude: training?.latitude ?? null,
      trainingGroundLongitude: training?.longitude ?? null,
      playingGround: playing ? str(data.playingGround) : null,
      playingGroundPlaceId: playing ? str(data.playingGroundPlaceId) : null,
      playingGroundLine1: str(data.playingGroundLine1),
      playingGroundLine2: str(data.playingGroundLine2),
      playingGroundCity: str(data.playingGroundCity),
      playingGroundRegion: str(data.playingGroundRegion),
      playingGroundPostcode: str(data.playingGroundPostcode),
      playingGroundCountry: playing ? str(data.playingGroundCountry) : null,
      playingGroundLatitude: playing?.latitude ?? null,
      playingGroundLongitude: playing?.longitude ?? null,
      previousResults: str(data.previousResults),
      level: str(data.level),
      institutionKind: type === 'INSTITUTION' ? (data.institutionKind as 'COLLEGE' | 'UNIVERSITY') : null,
      industryId: type === 'BRAND' ? str(data.industryId) : null,
      industryOther: type === 'BRAND' && data.industryId === 'other' ? str(data.industryOther) : null,
    }
    await tx.organisation.update({ where: { id: organisationId }, data: next })
    const changedFields = Object.entries(next)
      .filter(([key, value]) => String((current as Record<string, unknown>)[key] ?? '') !== String(value ?? ''))
      .map(([key]) => key)

    if (type === 'CLUB' || type === 'UNION') {
      const leagueIds = [...new Set((data.leagueIds as string[] | undefined) ?? [])]
      if (
        leagueIds.length &&
        (await tx.league.count({ where: { id: { in: leagueIds }, isActive: true } })) !== leagueIds.length
      ) {
        throw new DomainError('bad-reference', 'One of the chosen leagues is not available.')
      }
      await tx.organisationLeague.deleteMany({ where: { organisationId } })
      await tx.organisationLeague.createMany({ data: leagueIds.map((leagueId) => ({ organisationId, leagueId })) })
    }

    // A document added while the organisation is waiting for review goes with the open request.
    const documentId = str(data.documentFileId)
    if (!published && documentId) {
      const request = await tx.verificationRequest.findFirst({
        where: { organisationId, subject: 'ORGANISATION', status: 'PENDING' },
        select: { id: true },
      })
      if (request) {
        await tx.verificationDocument.upsert({
          where: { requestId_fileId: { requestId: request.id, fileId: documentId } },
          create: { requestId: request.id, fileId: documentId },
          update: {},
        })
      }
    }

    let pendingReview = false
    if (Object.keys(reviewed).length > 0) {
      await tx.organisationChangeRequest.updateMany({
        where: { organisationId, status: 'PENDING' },
        data: { status: 'REJECTED', reason: 'Replaced by a newer request' },
      })
      await tx.organisationChangeRequest.create({
        data: { organisationId, requestedById: userId, changes: reviewed as never },
      })
      await notifyStaffPending(tx, 'change', current.name)
      pendingReview = true
    }
    await audit(tx, {
      action: options.asStaff ? 'organisation.updated-by-staff' : 'organisation.updated',
      subjectType: 'Organisation',
      subjectId: organisationId,
      relatedOrgId: organisationId,
      data: options.asStaff ? { changedFields: changedFields.join(',') } : { pendingReview },
    })
    return { pendingReview }
  })
}

type Child = 'coach' | 'season' | 'trainingSession' | 'pathway'

async function nextOrder(tx: Tx, child: Child, organisationId: string): Promise<number> {
  const where = { organisationId }
  const result =
    child === 'coach'
      ? await tx.coach.aggregate({ where, _max: { sortOrder: true } })
      : child === 'season'
        ? await tx.season.aggregate({ where, _max: { sortOrder: true } })
        : child === 'trainingSession'
          ? await tx.trainingSession.aggregate({ where, _max: { sortOrder: true } })
          : await tx.clubPathway.aggregate({ where, _max: { sortOrder: true } })
  return (result._max.sortOrder ?? -1) + 1
}

export async function saveCoach(
  userId: string,
  organisationId: string,
  input: z.output<typeof coachSchema>,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await assertOwnFile(tx, input.photoFileId, userId, 'COACH_IMAGE')
    const data = {
      name: input.name,
      jobRole: input.jobRole,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      photoFileId: input.photoFileId ?? null,
    }
    if (input.id) {
      const result = await tx.coach.updateMany({ where: { id: input.id, organisationId }, data })
      if (result.count === 0) throw new DomainError('not-found', 'Entry not found.')
    } else {
      await tx.coach.create({
        data: { organisationId, ...data, sortOrder: await nextOrder(tx, 'coach', organisationId) },
      })
    }
  })
}

export async function saveSeason(organisationId: string, input: z.output<typeof seasonSchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    const data = { label: input.label, startDate: input.startDate, endDate: input.endDate }
    if (input.id) {
      const result = await tx.season.updateMany({ where: { id: input.id, organisationId }, data })
      if (result.count === 0) throw new DomainError('not-found', 'Entry not found.')
    } else {
      await tx.season.create({
        data: { organisationId, ...data, sortOrder: await nextOrder(tx, 'season', organisationId) },
      })
    }
  })
}

export async function saveTrainingSession(
  organisationId: string,
  input: z.output<typeof trainingSessionSchema>,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const data = { day: input.day, startTime: input.startTime, endTime: input.endTime }
    if (input.id) {
      const result = await tx.trainingSession.updateMany({ where: { id: input.id, organisationId }, data })
      if (result.count === 0) throw new DomainError('not-found', 'Entry not found.')
    } else {
      await tx.trainingSession.create({
        data: { organisationId, ...data, sortOrder: await nextOrder(tx, 'trainingSession', organisationId) },
      })
    }
  })
}

export async function savePathway(organisationId: string, input: z.output<typeof pathwaySchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    if (input.institutionId) {
      const institution = await tx.organisation.findFirst({
        where: { id: input.institutionId, type: 'INSTITUTION', status: 'PUBLISHED' },
        select: { id: true },
      })
      if (!institution) throw new DomainError('bad-reference', 'The chosen institution is not available.')
    }
    const data = {
      institutionId: input.institutionId ?? null,
      institutionText: input.institutionId ? null : (input.institutionText ?? null),
    }
    if (input.id) {
      const result = await tx.clubPathway.updateMany({ where: { id: input.id, organisationId }, data })
      if (result.count === 0) throw new DomainError('not-found', 'Entry not found.')
    } else {
      await tx.clubPathway.create({
        data: { organisationId, ...data, sortOrder: await nextOrder(tx, 'pathway', organisationId) },
      })
    }
  })
}

export async function deleteChild(organisationId: string, kind: Child, id: string): Promise<void> {
  const where = { id, organisationId }
  if (kind === 'coach') await db.coach.deleteMany({ where })
  else if (kind === 'season') await db.season.deleteMany({ where })
  else if (kind === 'trainingSession') await db.trainingSession.deleteMany({ where })
  else await db.clubPathway.deleteMany({ where })
}

/** A rejected organisation is sent for review again (03 section 8). */
export async function resubmitOrganisation(userId: string, organisationId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const org = await tx.organisation.findUnique({
      where: { id: organisationId },
      select: { status: true, name: true },
    })
    if (!org || org.status !== 'REJECTED')
      throw new DomainError('bad-state', 'This organisation cannot be sent for review.')
    await tx.organisation.update({ where: { id: organisationId }, data: { status: 'PENDING', statusReason: null } })
    await tx.verificationRequest.updateMany({
      where: { organisationId, subject: 'ORGANISATION', status: 'PENDING' },
      data: { status: 'SUPERSEDED', decidedAt: new Date() },
    })
    const request = await tx.verificationRequest.create({ data: { subject: 'ORGANISATION', organisationId } })
    await audit(tx, {
      action: 'organisation.resubmitted',
      subjectType: 'VerificationRequest',
      subjectId: request.id,
      relatedUserIds: [userId],
      relatedOrgId: organisationId,
    })
    await notifyStaffPending(tx, 'organisation', org.name)
  })
}
