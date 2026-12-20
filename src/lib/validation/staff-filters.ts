import { z } from 'zod'

import { pageNumber } from '@/lib/pagination'

type Params = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value)
const pick = <T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined =>
  (allowed as readonly string[]).includes(value ?? '') ? (value as T) : undefined
const isoDate = (value: string | undefined): string | undefined =>
  z.iso.date().safeParse(value).success ? value : undefined

export const userRoles = ['PLAYER', 'MANAGER', 'OFFLOAD_ADMIN', 'ADMINISTRATOR'] as const
export const userStatuses = ['ACTIVE', 'SUSPENDED', 'DELETED'] as const
export const documentStatuses = ['NONE', 'AWAITING_REVIEW', 'VERIFIED', 'REJECTED', 'REVOKED'] as const
export const orgTypes = ['CLUB', 'UNION', 'INSTITUTION', 'BRAND'] as const
export const orgStatuses = ['DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED', 'UNPUBLISHED', 'BANNED'] as const
/** NONE: the organisation has no subscription that is not ended. */
export const subscriptionStatuses = ['NONE', 'TRIALING', 'ACTIVE', 'PAST_DUE', 'PAUSED', 'ENDED'] as const

export type UserFilters = {
  q?: string
  role?: (typeof userRoles)[number]
  organisationType?: (typeof orgTypes)[number]
  verification?: (typeof documentStatuses)[number]
  status?: (typeof userStatuses)[number]
  country?: string
  from?: string
  to?: string
  page: number
}

export function parseUserFilters(params: Params): UserFilters {
  const country = first(params.country)?.toUpperCase()
  return {
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    role: pick(first(params.role), userRoles),
    organisationType: pick(first(params.organisationType), orgTypes),
    verification: pick(first(params.verification), documentStatuses),
    status: pick(first(params.status), userStatuses),
    country: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
    from: isoDate(first(params.from)),
    to: isoDate(first(params.to)),
    page: pageNumber(first(params.page)),
  }
}

/** The filters as plain strings, for links and for the export job. */
export function userFiltersToParams(f: UserFilters): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of ['q', 'role', 'organisationType', 'verification', 'status', 'country', 'from', 'to'] as const) {
    const value = f[key]
    if (value) out[key] = value
  }
  return out
}

/** PENDING: asked in the footer and has not clicked the confirmation link. Without a status, pending ones are left out. */
export const newsletterGuestStatuses = ['SUBSCRIBED', 'UNSUBSCRIBED', 'PENDING'] as const

export type NewsletterGuestFilters = {
  q?: string
  status?: (typeof newsletterGuestStatuses)[number]
  page: number
}

export function parseNewsletterGuestFilters(params: Params): NewsletterGuestFilters {
  return {
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    status: pick(first(params.status), newsletterGuestStatuses),
    page: pageNumber(first(params.page)),
  }
}

export function newsletterGuestFiltersToParams(f: NewsletterGuestFilters): Record<string, string> {
  const out: Record<string, string> = {}
  if (f.q) out.q = f.q
  if (f.status) out.status = f.status
  return out
}

export type OrganisationFilters = {
  q?: string
  type?: (typeof orgTypes)[number]
  status?: (typeof orgStatuses)[number]
  country?: string
  subscription?: (typeof subscriptionStatuses)[number]
  page: number
}

export function parseOrganisationFilters(params: Params): OrganisationFilters {
  const country = first(params.country)?.toUpperCase()
  return {
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    type: pick(first(params.type), orgTypes),
    status: pick(first(params.status), orgStatuses),
    country: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
    subscription: pick(first(params.subscription), subscriptionStatuses),
    page: pageNumber(first(params.page)),
  }
}

export type AuditFilters = {
  /** Part of a person's name or email. */
  user?: string
  /** Part of an organisation's name. */
  organisation?: string
  /** Event names, from the `action` value of the address: names separated by commas. */
  actions: string[]
  from?: string
  to?: string
  page: number
}

export function parseAuditFilters(params: Params): AuditFilters {
  const actions = (first(params.action) ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter((name) => /^[a-z0-9._-]{1,60}$/.test(name))
    .slice(0, 100)
  return {
    user: first(params.user)?.trim().slice(0, 100) || undefined,
    organisation: first(params.organisation)?.trim().slice(0, 100) || undefined,
    actions,
    from: isoDate(first(params.from)),
    to: isoDate(first(params.to)),
    page: pageNumber(first(params.page)),
  }
}
