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
