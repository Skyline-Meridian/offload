'use server'

import { z } from 'zod'

import type { FormState } from '@/lib/form-state'
import { keyFromText } from '@/lib/key'
import { idSchema } from '@/lib/validation/staff'
import { runStaff, parseForm } from '@/server/staff-action'
import {
  cancelAtPeriodEndByStaff,
  cancelNow,
  cancelTrial,
  changePlan,
  extendPeriod,
  extendTrial,
  giveTrial,
  refundPayment,
} from '@/server/services/billing/admin'
import {
  applyDiscountToSubscription,
  changeDiscountLimits,
  createDiscountCode,
  expireDiscountCode,
} from '@/server/services/billing/discounts'
import { addPlan, changePlanPrice, moveSubscribersToCurrentPrice, retirePlan } from '@/server/services/billing/plans'

const withId = <K extends string>(key: K) => z.object({ [key]: idSchema } as { [P in K]: typeof idSchema })

/** A date from a date field, taken as the end of that day in UTC. */
const endOfDay = z
  .string()
  .min(1, 'Choose a date.')
  .pipe(z.iso.date('Enter a valid date.'))
  .transform((v) => new Date(`${v}T23:59:59.000Z`))
const optionalEndOfDay = z.preprocess(
  (v) => (v === '' ? undefined : v),
  z.iso
    .date('Enter a valid date.')
    .transform((v) => new Date(`${v}T23:59:59.000Z`))
    .optional(),
)
const optionalInt = z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().int().min(1).optional())
/** An amount in pounds from a text field, as pence. */
const pounds = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 35.00.')
  .transform((v) => Math.round(Number(v) * 100))

// ─── Subscriptions ──────────────────────────────────────────────────────

export async function giveTrialAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('organisationId').extend({ planId: idSchema, endsAt: endOfDay }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    async (viewer) =>
      void (await giveTrial(viewer, {
        organisationId: parsed.data.organisationId,
        planId: parsed.data.planId,
        endsAt: parsed.data.endsAt,
      })),
    'Trial given.',
  )
}

export async function extendTrialAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId').extend({ endsAt: endOfDay }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) => extendTrial(viewer, parsed.data.subscriptionId, parsed.data.endsAt),
    'Trial extended.',
  )
}

export async function cancelTrialAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('billing.manage', (viewer) => cancelTrial(viewer, parsed.data.subscriptionId), 'Trial cancelled.')
}

export async function cancelAtPeriodEndAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) => cancelAtPeriodEndByStaff(viewer, parsed.data.subscriptionId),
    'The subscription will end at the end of the period.',
  )
}

export async function cancelNowAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('billing.manage', (viewer) => cancelNow(viewer, parsed.data.subscriptionId), 'Subscription ended.')
}

export async function extendPeriodAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId').extend({ endsAt: endOfDay }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) => extendPeriod(viewer, parsed.data.subscriptionId, parsed.data.endsAt),
    'Period extended. The time added is free.',
  )
}

export async function changePlanAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId').extend({ planId: idSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) => changePlan(viewer, parsed.data.subscriptionId, parsed.data.planId),
    'Plan changed.',
  )
}

/** Refunds a payment. When it is fully refunded and the box is ticked, the subscription ends at once (SUB-8.4). */
export async function refundAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    withId('paymentId').extend({
      subscriptionId: idSchema,
      amount: pounds,
      reason: z.string().trim().min(1, 'Give a reason for the refund.').max(500),
    }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  const cancelAfter = formData.get('cancelAfter') === 'on'
  let cancelled = false
  const result = await runStaff(
    'billing.manage',
    async (viewer) => {
      const outcome = await refundPayment(viewer, parsed.data.paymentId, parsed.data.amount, parsed.data.reason)
      if (outcome.fullyRefunded && cancelAfter) {
        await cancelNow(viewer, parsed.data.subscriptionId)
        cancelled = true
      }
    },
    'Refund sent.',
  )
  return result.status === 'ok' && cancelled
    ? { status: 'ok', message: 'Refund sent and the subscription ended.' }
    : result
}

export async function applyDiscountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId').extend({ discountCodeId: idSchema }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) => applyDiscountToSubscription(viewer, parsed.data.subscriptionId, parsed.data.discountCodeId),
    'Discount applied.',
  )
}

// ─── Discount codes ─────────────────────────────────────────────────────

export async function createDiscountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    z.object({
      code: z.string().trim().min(3, 'Use at least 3 characters.'),
      percentOff: z.coerce
        .number()
        .int()
        .min(1, 'Enter a percentage from 1 to 100.')
        .max(100, 'Enter a percentage from 1 to 100.'),
      duration: z.enum(['ONCE', 'REPEATING', 'FOREVER'], 'Choose how long it lasts.'),
      durationMonths: optionalInt,
      expiresAt: optionalEndOfDay,
      maxRedemptions: optionalInt,
    }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  // The plans field sends the chosen plans as one text, separated by commas. Empty means every plan.
  const planIds = String(formData.get('planIds') ?? '')
    .split(',')
    .filter(Boolean)
  if (!planIds.every((id) => idSchema.safeParse(id).success)) return { status: 'error', message: 'Choose valid plans.' }
  return runStaff(
    'billing.manage',
    async (viewer) => void (await createDiscountCode(viewer, { ...parsed.data, planIds })),
    'Discount code created.',
  )
}

export async function changeDiscountLimitsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    withId('discountId').extend({ expiresAt: optionalEndOfDay, maxRedemptions: optionalInt }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  return runStaff(
    'billing.manage',
    (viewer) =>
      changeDiscountLimits(viewer, parsed.data.discountId, {
        expiresAt: parsed.data.expiresAt ?? null,
        maxRedemptions: parsed.data.maxRedemptions ?? null,
      }),
    'Limits changed.',
  )
}

export async function expireDiscountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('discountId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('billing.manage', (viewer) => expireDiscountCode(viewer, parsed.data.discountId), 'Code expired.')
}

// ─── Plans (Administrators) ─────────────────────────────────────────────

export async function addPlanAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(
    z.object({
      name: z.string().trim().min(1, 'Enter a name.').max(100),
      organisationType: z.enum(['CLUB', 'UNION', 'INSTITUTION', 'BRAND'], 'Choose a type.'),
      interval: z.enum(['MONTH', 'YEAR'], 'Choose an interval.'),
      amount: pounds,
    }),
    formData,
  )
  if (!parsed.ok) return parsed.state
  const { amount, ...rest } = parsed.data
  // The key always comes from the name, so it cannot be typed or changed in the form.
  const key = keyFromText(rest.name, 40)
  if (key.length < 3) return { status: 'error', fieldErrors: { name: ['Use a longer name.'] } }
  return runStaff(
    'plans.manage',
    async (viewer) => void (await addPlan(viewer, { ...rest, key, amountPence: amount })),
    'Plan added.',
  )
}

export async function changePlanPriceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('planId').extend({ amount: pounds }), formData)
  if (!parsed.ok) return parsed.state
  return runStaff(
    'plans.manage',
    (viewer) => changePlanPrice(viewer, parsed.data.planId, parsed.data.amount),
    'New price set. New buyers pay it; current subscribers keep theirs until you move them.',
  )
}

export async function retirePlanAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('planId'), formData)
  if (!parsed.ok) return parsed.state
  return runStaff('plans.manage', (viewer) => retirePlan(viewer, parsed.data.planId), 'Plan retired.')
}

export async function moveSubscribersAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('planId'), formData)
  if (!parsed.ok) return parsed.state
  let moved = 0
  const result = await runStaff('plans.manage', async (viewer) => {
    moved = await moveSubscribersToCurrentPrice(viewer, parsed.data.planId)
  })
  if (result.status !== 'ok') return result
  if (moved === 0) return { status: 'ok', message: 'Nobody needed moving: everyone is on the current price.' }
  return {
    status: 'ok',
    message: `${moved} ${moved === 1 ? 'subscriber' : 'subscribers'} will pay the new price from their next renewal. They were told.`,
  }
}

/** Moves one subscription to the current price of its plan, from its next renewal. */
export async function moveSubscriptionToCurrentPriceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseForm(withId('subscriptionId').extend({ planId: idSchema }), formData)
  if (!parsed.ok) return parsed.state
  let moved = 0
  const result = await runStaff('plans.manage', async (viewer) => {
    moved = await moveSubscribersToCurrentPrice(viewer, parsed.data.planId, parsed.data.subscriptionId)
  })
  if (result.status !== 'ok') return result
  if (moved === 0) return { status: 'error', message: 'This subscription is already on the current price.' }
  return { status: 'ok', message: 'This subscription pays the new price from its next renewal. The manager was told.' }
}
