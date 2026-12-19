import 'server-only'

import { routes } from '@/lib/routes'
import { db } from '@/server/db'

export type StatLine = { label: string; value: number; href?: string }

export type RegistrationWeek = { week: string; PLAYER: number; MANAGER: number }

export type StaffStats = {
  users: StatLine[]
  organisations: StatLine[]
  activity: StatLine[]
  registrations: RegistrationWeek[]
}

type CountRow = Record<string, number>

/** All counts come from grouped queries. Messages and applications are plain counts: no query reads message text (ADM-5.1). */
export async function getStaffStats(): Promise<StaffStats> {
  const [users, organisations, offers, activity, weekly] = await Promise.all([
    db.$queryRaw<CountRow[]>`
      SELECT
        count(*) FILTER (WHERE "role" = 'PLAYER' AND "status" <> 'DELETED')::int AS "players",
        count(*) FILTER (WHERE "role" = 'MANAGER' AND "status" <> 'DELETED')::int AS "managers",
        count(*) FILTER (WHERE "role" IN ('OFFLOAD_ADMIN', 'ADMINISTRATOR') AND "status" <> 'DELETED')::int AS "staff",
        count(*) FILTER (WHERE "role" IN ('PLAYER', 'MANAGER') AND "documentStatus" = 'VERIFIED' AND "status" <> 'DELETED')::int AS "verified",
        count(*) FILTER (WHERE "role" IN ('PLAYER', 'MANAGER') AND "documentStatus" = 'AWAITING_REVIEW' AND "status" <> 'DELETED')::int AS "awaiting",
        count(*) FILTER (WHERE "status" = 'SUSPENDED')::int AS "suspended"
      FROM "User"`,
    db.$queryRaw<CountRow[]>`
      SELECT
        count(*) FILTER (WHERE "type" = 'CLUB')::int AS "clubs",
        count(*) FILTER (WHERE "type" = 'UNION')::int AS "unions",
        count(*) FILTER (WHERE "type" = 'INSTITUTION')::int AS "institutions",
        count(*) FILTER (WHERE "type" = 'BRAND')::int AS "brands",
        count(*) FILTER (WHERE "status" = 'PUBLISHED')::int AS "published",
        count(*) FILTER (WHERE "status" = 'PENDING')::int AS "pending",
        count(*) FILTER (WHERE "status" = 'UNPUBLISHED')::int AS "unpublished"
      FROM "Organisation" WHERE "deletedAt" IS NULL`,
    db.$queryRaw<CountRow[]>`
      SELECT
        count(*) FILTER (WHERE "status" = 'PUBLISHED')::int AS "open",
        count(*) FILTER (WHERE "status" = 'CLOSED')::int AS "closed",
        count(*) FILTER (WHERE "status" = 'EXPIRED')::int AS "expired"
      FROM "Offer"`,
    Promise.all([db.application.count(), db.message.count(), db.conversation.count()]),
    db.$queryRaw<{ week: Date; role: string; count: number }[]>`
      SELECT date_trunc('week', COALESCE("legacyRegisteredAt", "createdAt")) AS "week", "role"::text AS "role", count(*)::int AS "count"
      FROM "User"
      WHERE "role" IN ('PLAYER', 'MANAGER')
        AND COALESCE("legacyRegisteredAt", "createdAt") >= date_trunc('week', now()) - interval '11 weeks'
      GROUP BY 1, 2
      ORDER BY 1`,
  ])
  const u = users[0] ?? {}
  const o = organisations[0] ?? {}
  const f = offers[0] ?? {}
  const [applications, messages, conversations] = activity

  const weeks = new Map<string, RegistrationWeek>()
  const start = new Date()
  start.setUTCHours(0, 0, 0, 0)
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7) - 11 * 7)
  for (let i = 0; i < 12; i += 1) {
    const day = new Date(start.getTime() + i * 7 * 86_400_000).toISOString().slice(0, 10)
    weeks.set(day, { week: day, PLAYER: 0, MANAGER: 0 })
  }
  for (const row of weekly) {
    const entry = weeks.get(row.week.toISOString().slice(0, 10))
    if (entry && (row.role === 'PLAYER' || row.role === 'MANAGER')) entry[row.role] += row.count
  }

  return {
    users: [
      { label: 'Players', value: u.players ?? 0, href: `${routes.staff.users}?role=PLAYER` },
      { label: 'Managers', value: u.managers ?? 0, href: `${routes.staff.users}?role=MANAGER` },
      { label: 'Staff', value: u.staff ?? 0 },
      { label: 'Verified', value: u.verified ?? 0, href: `${routes.staff.users}?verification=VERIFIED` },
      { label: 'Awaiting review', value: u.awaiting ?? 0, href: `${routes.staff.users}?verification=AWAITING_REVIEW` },
      { label: 'Suspended', value: u.suspended ?? 0, href: `${routes.staff.users}?status=SUSPENDED` },
    ],
    organisations: [
      { label: 'Clubs', value: o.clubs ?? 0, href: `${routes.staff.organisations}?type=CLUB` },
      { label: 'Unions', value: o.unions ?? 0, href: `${routes.staff.organisations}?type=UNION` },
      {
        label: 'Colleges and universities',
        value: o.institutions ?? 0,
        href: `${routes.staff.organisations}?type=INSTITUTION`,
      },
      { label: 'Brands', value: o.brands ?? 0, href: `${routes.staff.organisations}?type=BRAND` },
      { label: 'Published', value: o.published ?? 0, href: `${routes.staff.organisations}?status=PUBLISHED` },
      { label: 'Waiting for review', value: o.pending ?? 0, href: `${routes.staff.organisations}?status=PENDING` },
      { label: 'Unpublished', value: o.unpublished ?? 0, href: `${routes.staff.organisations}?status=UNPUBLISHED` },
    ],
    activity: [
      { label: 'Open offers', value: f.open ?? 0 },
      { label: 'Closed offers', value: f.closed ?? 0 },
      { label: 'Expired offers', value: f.expired ?? 0 },
      { label: 'Applications', value: applications },
      { label: 'Conversations', value: conversations },
      { label: 'Messages', value: messages },
    ],
    registrations: [...weeks.values()],
  }
}
