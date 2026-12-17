import 'server-only'

import type { Prisma } from '@/generated/prisma/client'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import type { AuditFilters } from '@/lib/validation/staff-filters'
import type { AuditRow } from '@/lib/view-models/staff'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

type EventRow = {
  id: string
  createdAt: Date
  action: string
  subjectType: string
  subjectId: string
  actorKind: 'USER' | 'SYSTEM'
  actorId: string | null
  systemActor: string | null
  data: Prisma.JsonValue | null
  before: Prisma.JsonValue | null
  after: Prisma.JsonValue | null
}

function describe(value: Prisma.JsonValue | null): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  return Object.entries(value)
    .map(([key, v]) => `${key}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(', ')
}

/** Names come from the User row, so a deleted account shows as "Deleted user" (ADM-12.6). */
async function toRows(events: EventRow[]): Promise<AuditRow[]> {
  const ids = [...new Set(events.map((e) => e.actorId).filter((id): id is string => Boolean(id)))]
  const users = ids.length
    ? await db.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, firstName: true, lastName: true, status: true },
      })
    : []
  const labels = new Map(
    users.map((u) => [
      u.id,
      u.status === 'DELETED' ? 'Deleted user' : [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Unnamed',
    ]),
  )
  return events.map((e) => ({
    id: e.id,
    createdAt: e.createdAt,
    action: e.action,
    subjectType: e.subjectType,
    subjectId: e.subjectId,
    actorId: e.actorId,
    actorLabel:
      e.actorKind === 'SYSTEM'
        ? `System (${e.systemActor ?? 'unknown'})`
        : e.actorId
          ? (labels.get(e.actorId) ?? 'Deleted user')
          : 'Unknown',
    detail: [
      describe(e.data),
      e.before ? `before ${describe(e.before)}` : '',
      e.after ? `after ${describe(e.after)}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  }))
}

const select = {
  id: true,
  createdAt: true,
  action: true,
  subjectType: true,
  subjectId: true,
  actorKind: true,
  actorId: true,
  systemActor: true,
  data: true,
  before: true,
  after: true,
} as const

const MATCH_LIMIT = 200

/** Ids of the people whose name or email contains every word of the text. */
async function findUserIds(text: string): Promise<string[]> {
  const words = text.split(/\s+/).filter(Boolean)
  const rows = await db.user.findMany({
    where: {
      AND: words.map((word) => ({
        OR: [
          { firstName: { contains: word, mode: 'insensitive' as const } },
          { lastName: { contains: word, mode: 'insensitive' as const } },
          { email: { contains: word, mode: 'insensitive' as const } },
        ],
      })),
    },
    select: { id: true },
    take: MATCH_LIMIT,
  })
  return rows.map((r) => r.id)
}

async function findOrganisationIds(text: string): Promise<string[]> {
  const rows = await db.organisation.findMany({
    where: { name: { contains: text, mode: 'insensitive' } },
    select: { id: true },
    take: MATCH_LIMIT,
  })
  return rows.map((r) => r.id)
}

/** Every event name that is in the table. The Event filter adds the ones that are not in `auditEvents` (older data). */
export async function listAuditActions(): Promise<string[]> {
  const rows = await db.auditEvent.findMany({
    distinct: ['action'],
    select: { action: true },
    orderBy: { action: 'asc' },
  })
  return rows.map((r) => r.action)
}

/** One database query: up to 35 events, which is five pages. */
async function auditWindow(filters: Omit<AuditFilters, 'page'>, windowIndex: number): Promise<QueryWindow<AuditRow>> {
  'use cache'
  cacheStaffWindow()
  const and: Prisma.AuditEventWhereInput[] = []
  if (filters.user) {
    const ids = await findUserIds(filters.user)
    and.push({
      OR: [
        { actorId: { in: ids } },
        { relatedUserIds: { hasSome: ids } },
        { subjectType: 'User', subjectId: { in: ids } },
      ],
    })
  }
  if (filters.organisation) {
    const ids = await findOrganisationIds(filters.organisation)
    and.push({ OR: [{ relatedOrgId: { in: ids } }, { subjectType: 'Organisation', subjectId: { in: ids } }] })
  }
  if (filters.actions.length > 0) and.push({ action: { in: filters.actions } })
  if (filters.from) and.push({ createdAt: { gte: new Date(`${filters.from}T00:00:00.000Z`) } })
  if (filters.to)
    and.push({ createdAt: { lt: new Date(new Date(`${filters.to}T00:00:00.000Z`).getTime() + 86_400_000) } })
  const where: Prisma.AuditEventWhereInput = and.length ? { AND: and } : {}
  const [events, total] = await Promise.all([
    db.auditEvent.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select,
    }),
    db.auditEvent.count({ where }),
  ])
  return { rows: await toRows(events), total }
}

/** Staff search the audit log by person, organisation, event and date range (ADM-12.3). */
export async function searchAudit(filters: AuditFilters): Promise<Paged<AuditRow>> {
  const { page, ...rest } = filters
  return pageFrom(await auditWindow(rest, windowOf(page).index), page)
}

/** The timeline on a user or organisation page: events by them, about them or tied to them, newest first. */
export async function timelineFor(kind: 'user' | 'organisation', id: string): Promise<AuditRow[]> {
  const where: Prisma.AuditEventWhereInput =
    kind === 'user'
      ? { OR: [{ actorId: id }, { relatedUserIds: { has: id } }, { subjectType: 'User', subjectId: id }] }
      : { OR: [{ relatedOrgId: id }, { subjectType: 'Organisation', subjectId: id }] }
  const events = await db.auditEvent.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
    select,
  })
  return toRows(events)
}
