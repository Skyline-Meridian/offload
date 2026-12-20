import 'server-only'

import { NEWSLETTER_TAGS } from '@/lib/constants'
import { env } from '@/server/env'
import { log } from '@/server/log'

const KIT = 'https://api.kit.com/v4'

/** Who the newsletter goes to: an account holder (`member`) or someone who signed up in the footer (`guest`). */
export type NewsletterAudience = keyof typeof NEWSLETTER_TAGS

export type NewsletterPerson = { email: string; firstName: string | null; lastName: string | null }

/** `tag` is the tag name now on the person in Kit, or null when Kit was not called or could not be given the tag. */
export type SubscribeResult = { tag: string | null }

export type KitSubscriber = { id: number; state: string }

function headers(): Record<string, string> {
  if (!env.KIT_API_KEY) throw new Error('KIT_API_KEY is not set')
  return { 'Content-Type': 'application/json', 'X-Kit-Api-Key': env.KIT_API_KEY }
}

/** In redirect mode no call is made, so real people are never added to the list from test data. */
function isLive(): boolean {
  if (env.OUTBOUND_MODE === 'live') return true
  log.info('newsletter call skipped (redirect mode)')
  return false
}

function tagIdFor(audience: NewsletterAudience): string | undefined {
  return audience === 'member' ? env.KIT_TAG_ID : env.KIT_GUEST_TAG_ID
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** One Kit call. A 429 waits for the time Kit asks for and tries again (at most three times). */
async function kitCall(path: string, init: RequestInit = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${KIT}${path}`, { ...init, headers: headers() })
    if (response.status !== 429 || attempt >= 3) return response
    const wait = Number(response.headers.get('retry-after') ?? '10')
    await sleep(Math.min(Math.max(wait, 1), 60) * 1000)
  }
}

/** The subscriber with this address, in any state, or null when Kit does not have the person. */
async function findKitSubscriber(email: string): Promise<KitSubscriber | null> {
  const response = await kitCall(`/subscribers?email_address=${encodeURIComponent(email)}&status=all`)
  if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
  const body = (await response.json()) as { subscribers?: { id: number; state: string }[] }
  const found = body.subscribers?.[0]
  return found ? { id: found.id, state: found.state } : null
}

/**
 * Makes a confirmed person an active subscriber in Kit, with the tag of their audience. A member also loses the guest
 * tag, so a guest who registers moves from one tag to the other.
 *
 * Only call this for someone whose consent we hold: a person who clicked the link in our confirmation email, or an
 * account holder who ticked the box again after confirming before. Kit's form is set not to send its own confirmation
 * email, so adding a person to it makes them active at once, including a person who unsubscribed in Kit. A person
 * Kit marks as bounced or as a spam complaint is never reactivated.
 *
 * The call is safe to repeat: a person who is already active only gets the tags checked.
 */
export async function subscribeToNewsletter(
  person: NewsletterPerson,
  audience: NewsletterAudience,
): Promise<SubscribeResult> {
  if (!isLive()) return { tag: null }
  const existing = await findKitSubscriber(person.email)
  if (existing && (existing.state === 'bounced' || existing.state === 'complained')) {
    log.warn('newsletter: Kit marks this address as undeliverable, nobody was subscribed', { state: existing.state })
    return { tag: null }
  }

  // Creating is an upsert. A new person starts as unconfirmed (inactive); for someone Kit has, only the names change.
  const created = await kitCall('/subscribers', {
    method: 'POST',
    body: JSON.stringify({
      email_address: person.email,
      first_name: person.firstName ?? undefined,
      ...(person.lastName ? { fields: { last_name: person.lastName } } : {}),
      ...(existing ? {} : { state: 'inactive' }),
    }),
  })
  if (!created.ok) throw new Error(`Kit responded with status ${created.status}`)
  const body = (await created.json()) as { subscriber?: { id?: number; state?: string } }
  let subscriberId = existing?.id ?? body.subscriber?.id
  const state = existing?.state ?? body.subscriber?.state

  if (state !== 'active') {
    if (!env.KIT_FORM_ID) throw new Error('KIT_FORM_ID is not set, so nobody can be made active in Kit')
    const added = await kitCall(`/forms/${env.KIT_FORM_ID}/subscribers`, {
      method: 'POST',
      body: JSON.stringify({ email_address: person.email }),
    })
    if (!added.ok) throw new Error(`Kit responded with status ${added.status}`)
    // Kit's answer to the form call still shows the old state, so the state is read again.
    const after = await findKitSubscriber(person.email)
    if (after?.state !== 'active') {
      throw new Error(`Kit did not make the subscriber active (state ${after?.state ?? 'missing'})`)
    }
    subscriberId = after.id
  }

  const tagId = tagIdFor(audience)
  if (tagId) {
    const tagged = await kitCall(`/tags/${tagId}/subscribers`, {
      method: 'POST',
      body: JSON.stringify({ email_address: person.email }),
    })
    if (!tagged.ok) throw new Error(`Kit responded with status ${tagged.status}`)
  }

  if (audience === 'member' && env.KIT_GUEST_TAG_ID && subscriberId) {
    const removed = await kitCall(`/tags/${env.KIT_GUEST_TAG_ID}/subscribers/${subscriberId}`, { method: 'DELETE' })
    // 404 means the person did not have the guest tag, which is the usual case.
    if (!removed.ok && removed.status !== 404) throw new Error(`Kit responded with status ${removed.status}`)
  }
  return { tag: tagId ? NEWSLETTER_TAGS[audience] : null }
}

// ─── What the daily sync needs: read Kit, and small writes that wait for Kit's rate limit ──────────

type Page = { has_next_page?: boolean; end_cursor?: string | null }

/** Walks the pages of a Kit list and returns every item. */
async function kitList<T>(path: string, key: string): Promise<T[]> {
  const items: T[] = []
  let after: string | null = null
  for (let page = 0; page < 500; page++) {
    const separator = path.includes('?') ? '&' : '?'
    const response = await kitCall(
      `${path}${separator}per_page=1000${after ? `&after=${encodeURIComponent(after)}` : ''}`,
    )
    if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
    const body = (await response.json()) as Record<string, unknown> & { pagination?: Page }
    items.push(...((body[key] as T[] | undefined) ?? []))
    if (!body.pagination?.has_next_page || !body.pagination.end_cursor) break
    after = body.pagination.end_cursor
  }
  return items
}

/** Every subscriber in Kit, whatever the state, by lower-case email address. */
export async function listKitSubscribers(): Promise<Map<string, KitSubscriber>> {
  const rows = await kitList<{ id: number; email_address: string; state: string }>(
    '/subscribers?status=all',
    'subscribers',
  )
  return new Map(rows.map((r) => [r.email_address.trim().toLowerCase(), { id: r.id, state: r.state }]))
}

/** The addresses that carry one tag in Kit. */
export async function listKitTagMembers(tagId: string): Promise<Set<string>> {
  const rows = await kitList<{ email_address: string }>(`/tags/${tagId}/subscribers?status=all`, 'subscribers')
  return new Set(rows.map((r) => r.email_address.trim().toLowerCase()))
}

/**
 * When a person unsubscribed in Kit. Only the single-subscriber call returns it, not the lists. Null when Kit gives
 * no date, which the sync treats as "Kit's unsubscribe is the newer one".
 */
export async function getKitCanceledAt(subscriberId: number): Promise<Date | null> {
  const response = await kitCall(`/subscribers/${subscriberId}`)
  if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
  const body = (await response.json()) as { subscriber?: { canceled_at?: string | null } }
  const value = body.subscriber?.canceled_at
  return value ? new Date(value) : null
}

/** Whether Kit is called at all: only in live mode. Logs once per call when it is not. */
export const kitIsLive = isLive

export function newsletterTagIds(): { member: string | undefined; guest: string | undefined } {
  return { member: env.KIT_TAG_ID, guest: env.KIT_GUEST_TAG_ID }
}

/** Gives a subscriber one tag. Kit answers 200 or 201. */
export async function addKitTag(email: string, audience: NewsletterAudience): Promise<void> {
  const tagId = tagIdFor(audience)
  if (!tagId) throw new Error(`No Kit tag is set for ${audience}`)
  const response = await kitCall(`/tags/${tagId}/subscribers`, {
    method: 'POST',
    body: JSON.stringify({ email_address: email }),
  })
  if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
}

/** Takes the tag of an audience away from a subscriber. A subscriber without that tag (404) is fine. */
export async function removeKitTag(subscriberId: number, audience: NewsletterAudience): Promise<void> {
  const tagId = tagIdFor(audience)
  if (!tagId) return
  const response = await kitCall(`/tags/${tagId}/subscribers/${subscriberId}`, { method: 'DELETE' })
  if (!response.ok && response.status !== 404) throw new Error(`Kit responded with status ${response.status}`)
}

export async function unsubscribeKitSubscriber(subscriberId: number): Promise<void> {
  const response = await kitCall(`/subscribers/${subscriberId}/unsubscribe`, { method: 'POST' })
  if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
}

/** The pause between two writes in the sync, so a long run stays well under Kit's rate limit. */
export const KIT_WRITE_PAUSE_MS = 1500
export { sleep as kitPause }

export async function unsubscribeFromNewsletter(email: string): Promise<void> {
  if (!isLive()) return
  const found = await findKitSubscriber(email)
  if (!found) return
  await unsubscribeKitSubscriber(found.id)
}
