import 'server-only'

import type { OrganisationType, Prisma } from '@/generated/prisma/client'
import { countryName } from '@/lib/countries'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import type { ChangeRow, QueueRow, ReviewData } from '@/lib/view-models/staff'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

export const userTabs = {
  players: { label: 'Players', subject: 'PLAYER', type: null },
  'club-managers': { label: 'Club managers', subject: 'MANAGER', type: 'CLUB' },
  'union-managers': { label: 'Union managers', subject: 'MANAGER', type: 'UNION' },
  'college-university-managers': { label: 'College and university managers', subject: 'MANAGER', type: 'INSTITUTION' },
  'brand-managers': { label: 'Brand managers', subject: 'MANAGER', type: 'BRAND' },
  // Managers whose request has no organisation, which happens for accounts brought over from WordPress.
  'managers-no-organisation': { label: 'Managers without an organisation', subject: 'MANAGER', type: 'NONE' },
} as const

export const organisationTabs = {
  clubs: { label: 'Clubs', type: 'CLUB' },
  unions: { label: 'Unions', type: 'UNION' },
  'colleges-universities': { label: 'Colleges and universities', type: 'INSTITUTION' },
  brands: { label: 'Brands', type: 'BRAND' },
} as const

export type UserTab = keyof typeof userTabs
export type OrganisationTab = keyof typeof organisationTabs
export type QueueSort = 'oldest' | 'newest' | 'name'

export type PendingCounts = {
  users: Record<UserTab, number>
  organisations: Record<OrganisationTab, number>
  changes: number
  total: number
  /** When the oldest waiting item was submitted. */
  oldestAt: Date | null
}

/** One grouped query for the menu counts (ADM-4.10). */
export async function getPendingCounts(): Promise<PendingCounts> {
  const [groups, changes, oldestRequest, oldestChange] = await Promise.all([
    db.$queryRaw<{ subject: string; type: OrganisationType | null; count: number }[]>`
      SELECT v."subject"::text AS "subject", o."type"::text AS "type", count(*)::int AS "count"
      FROM "VerificationRequest" v
      LEFT JOIN "Organisation" o ON o."id" = v."organisationId"
      WHERE v."status" = 'PENDING'
      GROUP BY v."subject", o."type"`,
    db.organisationChangeRequest.count({ where: { status: 'PENDING' } }),
    db.verificationRequest.aggregate({ where: { status: 'PENDING' }, _min: { submittedAt: true } }),
    db.organisationChangeRequest.aggregate({ where: { status: 'PENDING' }, _min: { createdAt: true } }),
  ])
  const dates = [oldestRequest._min.submittedAt, oldestChange._min.createdAt].filter((d): d is Date => d !== null)
  const oldestAt = dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null
  const users: Record<UserTab, number> = {
    players: 0,
    'club-managers': 0,
    'union-managers': 0,
    'college-university-managers': 0,
    'brand-managers': 0,
    'managers-no-organisation': 0,
  }
  const organisations: Record<OrganisationTab, number> = { clubs: 0, unions: 0, 'colleges-universities': 0, brands: 0 }
  for (const g of groups) {
    if (g.subject === 'PLAYER') users.players += g.count
    else if (g.subject === 'MANAGER') {
      // Only the manager tabs: the Players tab also has no organisation type, so it must not take these.
      const tab = (Object.keys(userTabs) as UserTab[]).find(
        (t) => userTabs[t].subject === 'MANAGER' && userTabs[t].type === (g.type ?? 'NONE'),
      )
      if (tab) users[tab] += g.count
    } else {
      const tab = (Object.keys(organisationTabs) as OrganisationTab[]).find((t) => organisationTabs[t].type === g.type)
      if (tab) organisations[tab] += g.count
    }
  }
  const total =
    Object.values(users).reduce((a, b) => a + b, 0) + Object.values(organisations).reduce((a, b) => a + b, 0) + changes
  return { users, organisations, changes, total, oldestAt }
}

type QueueQuery = {
  subject: 'PLAYER' | 'MANAGER' | 'ORGANISATION'
  /** `NONE` is a manager request that has no organisation. Null means the type does not matter. */
  organisationType: OrganisationType | 'NONE' | null
  q: string
  sort: QueueSort
  page: number
}

const fullName = (u: { firstName: string | null; lastName: string | null } | null): string =>
  [u?.firstName, u?.lastName].filter(Boolean).join(' ') || 'Unnamed'

/** The pending requests of one list: oldest first by default, searchable by name or email (ADM-6.1). */
export async function listVerificationQueue(query: QueueQuery): Promise<Paged<QueueRow>> {
  const { page, ...rest } = query
  return pageFrom(await queueWindow(rest, windowOf(page).index), page)
}

/** One database query: up to 35 pending requests, which is five pages. */
async function queueWindow(query: Omit<QueueQuery, 'page'>, windowIndex: number): Promise<QueryWindow<QueueRow>> {
  'use cache'
  cacheStaffWindow()
  const search = query.q.trim()
  const where: Prisma.VerificationRequestWhereInput = {
    status: 'PENDING',
    subject: query.subject,
    ...(query.organisationType === 'NONE'
      ? { organisationId: null }
      : query.organisationType
        ? { organisation: { type: query.organisationType } }
        : {}),
    ...(search
      ? {
          OR: [
            {
              user: {
                OR: [
                  { firstName: { contains: search, mode: 'insensitive' } },
                  { lastName: { contains: search, mode: 'insensitive' } },
                  { email: { contains: search, mode: 'insensitive' } },
                ],
              },
            },
            { organisation: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  }
  const orderBy: Prisma.VerificationRequestOrderByWithRelationInput[] =
    query.sort === 'name'
      ? [
          query.subject === 'ORGANISATION' ? { organisation: { name: 'asc' } } : { user: { lastName: 'asc' } },
          { id: 'asc' },
        ]
      : [{ submittedAt: query.sort === 'newest' ? 'desc' : 'asc' }, { id: 'asc' }]

  const [rows, total] = await Promise.all([
    db.verificationRequest.findMany({
      where,
      orderBy,
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select: {
        id: true,
        subject: true,
        isClaim: true,
        submittedAt: true,
        possibleDuplicateOfId: true,
        user: { select: { firstName: true, lastName: true, email: true } },
        organisation: { select: { name: true, type: true } },
      },
    }),
    db.verificationRequest.count({ where }),
  ])
  const duplicateIds = rows.map((r) => r.possibleDuplicateOfId).filter((id): id is string => Boolean(id))
  const duplicates = duplicateIds.length
    ? await db.organisation.findMany({ where: { id: { in: duplicateIds } }, select: { id: true, name: true } })
    : []
  const duplicateName = new Map(duplicates.map((d) => [d.id, d.name]))
  return {
    rows: rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      name: r.subject === 'ORGANISATION' ? (r.organisation?.name ?? 'Unnamed') : fullName(r.user),
      email: r.user?.email ?? null,
      organisationName: r.subject === 'MANAGER' ? (r.organisation?.name ?? null) : null,
      organisationType: r.organisation?.type ?? null,
      isClaim: r.isClaim,
      submittedAt: r.submittedAt,
      duplicateName: r.possibleDuplicateOfId
        ? (duplicateName.get(r.possibleDuplicateOfId) ?? 'Another organisation')
        : null,
      duplicateId: r.possibleDuplicateOfId,
    })),
    total,
  }
}

const changeLabels: Record<string, string> = {
  name: 'Name',
  country: 'Country',
  registrationNumber: 'Registration number',
  documentFileId: 'Document',
}

/** A changed value as text: a document as a word, a country by its name, anything else as it is. */
function changeValue(key: string, value: unknown, documentText: string): string {
  if (key === 'documentFileId') return value ? documentText : 'None'
  if (key === 'country') return countryName(String(value ?? '')) || 'None'
  return String(value ?? 'None')
}

/** Pending organisation changes with the current and the requested values side by side. */
export async function listPendingChanges(page: number): Promise<Paged<ChangeRow>> {
  return pageFrom(await changesWindow(windowOf(page).index), page)
}

/** One database query: up to 35 pending changes, which is five pages. */
async function changesWindow(windowIndex: number): Promise<QueryWindow<ChangeRow>> {
  'use cache'
  cacheStaffWindow()
  const where = { status: 'PENDING' as const }
  const [rows, total] = await Promise.all([
    db.organisationChangeRequest.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      include: {
        organisation: {
          select: { id: true, name: true, country: true, registrationNumber: true, documentFileId: true },
        },
      },
    }),
    db.organisationChangeRequest.count({ where }),
  ])
  return {
    rows: rows.map((r) => {
      const changes = r.changes as Record<string, unknown>
      const current: Record<string, unknown> = r.organisation
      return {
        id: r.id,
        organisationId: r.organisation.id,
        organisationName: r.organisation.name,
        requestedAt: r.createdAt,
        changes: Object.entries(changes).map(([key, value]) => ({
          label: changeLabels[key] ?? key,
          before: changeValue(key, current[key], 'Current document'),
          after: changeValue(key, value, 'New document'),
        })),
      }
    }),
    total,
  }
}

/** One request with the person or organisation, its documents and the earlier decisions. */
export async function getReview(requestId: string): Promise<ReviewData | null> {
  const request = await db.verificationRequest.findUnique({
    where: { id: requestId },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          documentStatus: true,
          isEmailVerified: true,
          dateOfBirth: true,
          nationalities: true,
        },
      },
      organisation: {
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          country: true,
          registrationNumber: true,
          website: true,
          city: true,
          documentFileId: true,
          members: {
            where: { status: { in: ['PENDING', 'ACTIVE'] } },
            select: { user: { select: { firstName: true, lastName: true } } },
          },
        },
      },
      documents: { select: { file: { select: { id: true, mimeType: true, purpose: true } } } },
    },
  })
  if (!request) return null

  const documents = request.documents.map((d) => ({
    fileId: d.file.id,
    mimeType: d.file.mimeType,
    label: d.file.purpose === 'IDENTITY_DOCUMENT' ? 'Identity document' : 'Organisation document',
  }))
  // An organisation's document may be attached to the organisation only, not to the request.
  if (
    request.subject === 'ORGANISATION' &&
    request.organisation?.documentFileId &&
    !documents.some((d) => d.fileId === request.organisation?.documentFileId)
  ) {
    const file = await db.file.findUnique({
      where: { id: request.organisation.documentFileId },
      select: { id: true, mimeType: true },
    })
    if (file) documents.push({ fileId: file.id, mimeType: file.mimeType, label: 'Organisation document' })
  }

  const history = await db.verificationRequest.findMany({
    where: {
      id: { not: requestId },
      subject: request.subject,
      ...(request.subject === 'ORGANISATION' ? { organisationId: request.organisationId } : { userId: request.userId }),
    },
    orderBy: { submittedAt: 'desc' },
    take: 20,
    select: { id: true, status: true, decidedAt: true, reason: true, subject: true },
  })
  const duplicate = request.possibleDuplicateOfId
    ? await db.organisation.findUnique({
        where: { id: request.possibleDuplicateOfId },
        select: { id: true, name: true, city: true },
      })
    : null

  return {
    id: request.id,
    subject: request.subject,
    status: request.status,
    submittedAt: request.submittedAt,
    isClaim: request.isClaim,
    person: request.user
      ? {
          id: request.user.id,
          name: fullName(request.user),
          email: request.user.email,
          role: request.user.role,
          documentStatus: request.user.documentStatus,
          isEmailVerified: request.user.isEmailVerified,
          dateOfBirth: request.user.dateOfBirth,
          nationalities: request.user.nationalities,
        }
      : null,
    organisation: request.organisation
      ? {
          id: request.organisation.id,
          name: request.organisation.name,
          type: request.organisation.type,
          status: request.organisation.status,
          country: request.organisation.country,
          registrationNumber: request.organisation.registrationNumber,
          website: request.organisation.website,
          city: request.organisation.city,
          managers: request.organisation.members.map((m) => fullName(m.user)),
        }
      : null,
    duplicate,
    documents,
    history,
  }
}
