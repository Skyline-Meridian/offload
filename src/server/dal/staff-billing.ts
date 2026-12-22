import 'server-only'

import type { OrganisationType, Prisma, SubscriptionStatus } from '@/generated/prisma/client'
import { pageFrom, STAFF_QUERY_SIZE, windowOf, type Paged, type QueryWindow } from '@/lib/pagination'
import { db } from '@/server/db'
import { cacheStaffWindow } from '@/server/staff-cache'

export type BillingStats = {
  perPlan: { plan: string; count: number }[]
  mrrPence: number
  failedLast30: number
  renewalsNext30: number
}

const DAY_MS = 86_400_000

/**
 * Billing figures from the local tables, which the webhooks keep in step with Stripe (ADM-5.1).
 * Monthly recurring revenue: monthly plans at their price, annual plans at price / 12, after recurring discounts, trials as zero.
 */
export async function billingStats(): Promise<BillingStats> {
  const now = new Date()
  const [perPlan, mrr, failed, renewals] = await Promise.all([
    db.$queryRaw<{ plan: string; count: number }[]>`
      SELECT p."name" AS "plan", count(*)::int AS "count"
      FROM "Subscription" s JOIN "Plan" p ON p."id" = s."planId"
      WHERE s."status" IN ('ACTIVE', 'PAST_DUE', 'TRIALING')
      GROUP BY p."id", p."name", p."sortOrder"
      ORDER BY p."sortOrder"`,
    db.$queryRaw<{ mrr: number | null }[]>`
      SELECT sum(
        pp."amountPence" * (100 - COALESCE(
          CASE WHEN dc."duration" = 'FOREVER'
                 OR (dc."duration" = 'REPEATING' AND s."startedAt" + make_interval(months => COALESCE(dc."durationMonths", 0)) > now())
               THEN dc."percentOff" END, 0)) / 100.0
        / CASE WHEN p."interval" = 'YEAR' THEN 12 ELSE 1 END
      )::float AS "mrr"
      FROM "Subscription" s
      JOIN "Plan" p ON p."id" = s."planId"
      JOIN "PlanPrice" pp ON pp."id" = s."planPriceId"
      LEFT JOIN "DiscountCode" dc ON dc."id" = s."discountCodeId"
      WHERE s."kind" = 'PAID' AND s."status" IN ('ACTIVE', 'PAST_DUE')`,
    db.payment.count({ where: { status: 'FAILED', createdAt: { gte: new Date(now.getTime() - 30 * DAY_MS) } } }),
    db.subscription.count({
      where: {
        kind: 'PAID',
        status: 'ACTIVE',
        isCancelledAtPeriodEnd: false,
        currentPeriodEnd: { gte: now, lt: new Date(now.getTime() + 30 * DAY_MS) },
      },
    }),
  ])
  return { perPlan, mrrPence: Math.round(mrr[0]?.mrr ?? 0), failedLast30: failed, renewalsNext30: renewals }
}

export type SubscriptionFilters = {
  /** Words to find in the organisation name, the plan name, a manager's name or email, or the Stripe subscription id. */
  q?: string
  status?: SubscriptionStatus
  planId?: string
  type?: OrganisationType
  startFrom?: string
  startTo?: string
  endFrom?: string
  endTo?: string
  page: number
}

const dayStart = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`)
const dayAfter = (iso: string): Date => new Date(dayStart(iso).getTime() + DAY_MS)

export type SubscriptionRow = {
  id: string
  organisationId: string
  organisationName: string
  planName: string
  kind: 'PAID' | 'TRIAL'
  status: SubscriptionStatus
  pricePence: number | null
  startedAt: Date
  currentPeriodEnd: Date | null
  isCancelledAtPeriodEnd: boolean
}

/**
 * The database filter for the subscriptions list. Every word of the search must match something, so "jordan angel"
 * finds a manager by first and last name and "harlequins women" finds an organisation. A word can match the
 * organisation name, the plan name, the name or email of a manager of the organisation, or the Stripe subscription id.
 */
export function subscriptionWhere(filters: Omit<SubscriptionFilters, 'page'>): Prisma.SubscriptionWhereInput {
  const and: Prisma.SubscriptionWhereInput[] = []
  for (const word of (filters.q ?? '').split(/\s+/).filter(Boolean).slice(0, 5)) {
    const text = { contains: word, mode: 'insensitive' } as const
    and.push({
      OR: [
        { organisation: { name: text } },
        { plan: { name: text } },
        { stripeSubscriptionId: { contains: word } },
        {
          organisation: {
            members: {
              some: {
                status: { in: ['PENDING', 'ACTIVE'] },
                user: { OR: [{ email: text }, { firstName: text }, { lastName: text }] },
              },
            },
          },
        },
      ],
    })
  }
  if (filters.status) and.push({ status: filters.status })
  if (filters.planId) and.push({ planId: filters.planId })
  if (filters.type) and.push({ organisation: { type: filters.type } })
  if (filters.startFrom) and.push({ startedAt: { gte: dayStart(filters.startFrom) } })
  if (filters.startTo) and.push({ startedAt: { lt: dayAfter(filters.startTo) } })
  if (filters.endFrom) and.push({ currentPeriodEnd: { gte: dayStart(filters.endFrom) } })
  if (filters.endTo) and.push({ currentPeriodEnd: { lt: dayAfter(filters.endTo) } })
  return and.length ? { AND: and } : {}
}

/** One database query: up to 35 subscriptions, which is five pages. */
async function subscriptionsWindow(
  filters: Omit<SubscriptionFilters, 'page'>,
  windowIndex: number,
): Promise<QueryWindow<SubscriptionRow>> {
  'use cache'
  cacheStaffWindow()
  const where = subscriptionWhere(filters)
  const [rows, total] = await Promise.all([
    db.subscription.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: windowIndex * STAFF_QUERY_SIZE,
      take: STAFF_QUERY_SIZE,
      select: {
        id: true,
        organisationId: true,
        kind: true,
        status: true,
        planPriceId: true,
        startedAt: true,
        currentPeriodEnd: true,
        isCancelledAtPeriodEnd: true,
        plan: { select: { name: true } },
        organisation: { select: { name: true } },
      },
    }),
    db.subscription.count({ where }),
  ])
  const priceIds = rows.map((r) => r.planPriceId).filter((id): id is string => Boolean(id))
  const prices = priceIds.length
    ? await db.planPrice.findMany({ where: { id: { in: priceIds } }, select: { id: true, amountPence: true } })
    : []
  const priceOf = new Map(prices.map((p) => [p.id, p.amountPence]))
  return {
    rows: rows.map((r) => ({
      id: r.id,
      organisationId: r.organisationId,
      organisationName: r.organisation.name,
      planName: r.plan.name,
      kind: r.kind,
      status: r.status,
      pricePence: r.planPriceId ? (priceOf.get(r.planPriceId) ?? null) : null,
      startedAt: r.startedAt,
      currentPeriodEnd: r.currentPeriodEnd,
      isCancelledAtPeriodEnd: r.isCancelledAtPeriodEnd,
    })),
    total,
  }
}

export async function listStaffSubscriptions(filters: SubscriptionFilters): Promise<Paged<SubscriptionRow>> {
  const { page, ...rest } = filters
  return pageFrom(await subscriptionsWindow(rest, windowOf(page).index), page)
}

export async function getStaffSubscription(id: string) {
  const subscription = await db.subscription.findUnique({
    where: { id },
    include: {
      plan: {
        select: { id: true, name: true, interval: true, organisationType: true, isActive: true, currentPriceId: true },
      },
      organisation: { select: { id: true, name: true, type: true, status: true } },
      discountCode: { select: { id: true, code: true, percentOff: true, duration: true } },
      payments: { orderBy: { createdAt: 'desc' }, include: { refunds: { orderBy: { createdAt: 'desc' } } } },
    },
  })
  if (!subscription) return null
  const [price, plans, codes] = await Promise.all([
    subscription.planPriceId
      ? db.planPrice.findUnique({ where: { id: subscription.planPriceId }, select: { amountPence: true } })
      : null,
    db.plan.findMany({
      where: { isActive: true, organisationType: subscription.organisation.type },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true },
    }),
    db.discountCode.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, percentOff: true },
    }),
  ])
  // A paid subscription on an older price than its plan's current one can be moved to the current price.
  const currentPrice = subscription.plan.currentPriceId
    ? await db.planPrice.findUnique({ where: { id: subscription.plan.currentPriceId }, select: { amountPence: true } })
    : null
  const canMoveToCurrentPrice =
    subscription.kind === 'PAID' &&
    subscription.status !== 'ENDED' &&
    Boolean(subscription.stripeSubscriptionId) &&
    subscription.plan.isActive &&
    Boolean(subscription.plan.currentPriceId) &&
    subscription.planPriceId !== subscription.plan.currentPriceId
  return {
    ...subscription,
    pricePence: price?.amountPence ?? null,
    currentPricePence: currentPrice?.amountPence ?? null,
    canMoveToCurrentPrice,
    planOptions: plans,
    discountOptions: codes,
  }
}

export type StaffSubscription = NonNullable<Awaited<ReturnType<typeof getStaffSubscription>>>

export async function listStaffDiscountCodes() {
  return db.discountCode.findMany({
    orderBy: { createdAt: 'desc' },
    include: { plans: { select: { plan: { select: { name: true } } } } },
  })
}

export async function listStaffPlans() {
  const plans = await db.plan.findMany({
    orderBy: [{ organisationType: 'asc' }, { sortOrder: 'asc' }],
    include: { prices: true, _count: { select: { subscriptions: { where: { status: { not: 'ENDED' } } } } } },
  })
  // Paid subscriptions that are still on an older price than the plan's current one: the ones "move" would change.
  const paid = await db.subscription.findMany({
    where: { kind: 'PAID', status: { not: 'ENDED' } },
    select: { planId: true, planPriceId: true },
  })
  const movable = new Map<string, number>()
  for (const sub of paid) {
    const current = plans.find((p) => p.id === sub.planId)?.currentPriceId
    if (current && sub.planPriceId !== current) movable.set(sub.planId, (movable.get(sub.planId) ?? 0) + 1)
  }
  return plans.map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    organisationType: p.organisationType,
    interval: p.interval,
    isActive: p.isActive,
    currentPricePence: p.prices.find((x) => x.id === p.currentPriceId)?.amountPence ?? null,
    subscribers: p._count.subscriptions,
    movable: movable.get(p.id) ?? 0,
  }))
}

export async function listPlanOptions() {
  return db.plan.findMany({
    where: { isActive: true },
    orderBy: [{ organisationType: 'asc' }, { sortOrder: 'asc' }],
    select: { id: true, name: true, organisationType: true },
  })
}
