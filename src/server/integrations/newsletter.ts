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

/**
 * Adds the person to Kit with the tag of their audience. A member also loses the guest tag, so a guest who registers
 * moves from one tag to the other. Kit does not change the state of someone who unsubscribed there, so that person is
 * asked to confirm by email instead and gets no tag from us until Kit tells us they confirmed.
 */
export async function subscribeToNewsletter(
  person: NewsletterPerson,
  audience: NewsletterAudience,
): Promise<SubscribeResult> {
  if (!isLive()) return { tag: null }
  const created = await fetch(`${KIT}/subscribers`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      email_address: person.email,
      first_name: person.firstName ?? undefined,
      ...(person.lastName ? { fields: { last_name: person.lastName } } : {}),
    }),
  })
  if (!created.ok) throw new Error(`Kit responded with status ${created.status}`)
  const body = (await created.json()) as { subscriber?: { id?: number; state?: string } }
  const subscriber = body.subscriber
  if (subscriber?.state && subscriber.state !== 'active') {
    // Kit never re-activates someone who unsubscribed because an API call asked for it. Adding them to the form makes
    // Kit email them a confirmation; when they confirm, Kit's "subscriber activated" webhook gives them the tag.
    if (env.KIT_FORM_ID) {
      const added = await fetch(`${KIT}/forms/${env.KIT_FORM_ID}/subscribers`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ email_address: person.email }),
      })
      if (!added.ok) throw new Error(`Kit responded with status ${added.status}`)
      log.info('newsletter: the person had unsubscribed, Kit was asked to send a confirmation email', {
        state: subscriber.state,
      })
    } else {
      log.warn('newsletter: the person is not active in Kit and no Kit form is set, nobody was subscribed again', {
        state: subscriber.state,
      })
    }
    return { tag: null }
  }

  const tagId = tagIdFor(audience)
  if (tagId) {
    const tagged = await fetch(`${KIT}/tags/${tagId}/subscribers`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email_address: person.email }),
    })
    if (!tagged.ok) throw new Error(`Kit responded with status ${tagged.status}`)
  }

  if (audience === 'member' && env.KIT_GUEST_TAG_ID && subscriber?.id) {
    const removed = await fetch(`${KIT}/tags/${env.KIT_GUEST_TAG_ID}/subscribers/${subscriber.id}`, {
      method: 'DELETE',
      headers: headers(),
    })
    // 404 means the person did not have the guest tag, which is the usual case.
    if (!removed.ok && removed.status !== 404) throw new Error(`Kit responded with status ${removed.status}`)
  }
  return { tag: tagId ? NEWSLETTER_TAGS[audience] : null }
}

// ─── What the daily sync needs: read Kit, and small writes that wait for Kit's rate limit ──────────

export type KitSubscriber = { id: number; state: string }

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
  const found = await fetch(`${KIT}/subscribers?email_address=${encodeURIComponent(email)}`, { headers: headers() })
  if (!found.ok) throw new Error(`Kit responded with status ${found.status}`)
  const body = (await found.json()) as { subscribers?: { id: number }[] }
  const id = body.subscribers?.[0]?.id
  if (!id) return
  const response = await fetch(`${KIT}/subscribers/${id}/unsubscribe`, { method: 'POST', headers: headers() })
  if (!response.ok) throw new Error(`Kit responded with status ${response.status}`)
}
