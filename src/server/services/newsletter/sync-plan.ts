import 'server-only'

import type { KitSubscriber, NewsletterAudience } from '@/server/integrations/newsletter'

/** A person our database says should be on the newsletter, and with which tag. */
export type WantedPerson = {
  email: string
  audience: NewsletterAudience
  firstName: string | null
  lastName: string | null
  /** Which row stores the tag: the user or the guest. */
  ref: { userId: string } | { guestId: string }
}

/** What Kit holds, read once at the start of a run. */
export type KitState = {
  subscribers: Map<string, KitSubscriber>
  /** Addresses that carry the member tag and the guest tag. */
  tagged: Record<NewsletterAudience, Set<string>>
}

export type SyncAction =
  /** Not in Kit at all: add them with their tag. */
  | { type: 'subscribe'; person: WantedPerson }
  /** Active in Kit but without the tag of their audience. */
  | { type: 'tag'; person: WantedPerson }
  /** Active in Kit with the tag of the other audience (a guest who registered, or the reverse). */
  | { type: 'untag'; email: string; subscriberId: number; audience: NewsletterAudience }
  /** Our database says unsubscribed (or removed) but Kit still sends to them. */
  | { type: 'unsubscribe'; email: string; subscriberId: number }

export type SyncPlan = {
  actions: SyncAction[]
  /** Wanted by us, but not active in Kit (they unsubscribed there, bounced, or have not confirmed). Nothing is done. */
  blocked: { email: string; state: string }[]
  /** Already as they should be. */
  inSync: number
}

const other = (audience: NewsletterAudience): NewsletterAudience => (audience === 'member' ? 'guest' : 'member')

/**
 * Compares our database with Kit and says what Kit needs. The database is the source: people we want are added and
 * tagged, and people we do not want are unsubscribed. Two things Kit knows better are left alone. Someone who is
 * unsubscribed, bounced or unconfirmed in Kit is never subscribed again by a call (Kit only allows that through its
 * own confirmation email), and a Kit subscriber we have no record of (for example from another Kit form) is not ours
 * to change.
 */
export function planNewsletterSync(wanted: WantedPerson[], unwanted: Set<string>, kit: KitState): SyncPlan {
  const plan: SyncPlan = { actions: [], blocked: [], inSync: 0 }
  const wantedEmails = new Set<string>()

  for (const person of wanted) {
    wantedEmails.add(person.email)
    const known = kit.subscribers.get(person.email)
    if (!known) {
      plan.actions.push({ type: 'subscribe', person })
      continue
    }
    if (known.state !== 'active') {
      plan.blocked.push({ email: person.email, state: known.state })
      continue
    }
    let changed = false
    if (!kit.tagged[person.audience].has(person.email)) {
      plan.actions.push({ type: 'tag', person })
      changed = true
    }
    if (kit.tagged[other(person.audience)].has(person.email)) {
      plan.actions.push({
        type: 'untag',
        email: person.email,
        subscriberId: known.id,
        audience: other(person.audience),
      })
      changed = true
    }
    if (!changed) plan.inSync += 1
  }

  for (const email of unwanted) {
    // An address that is wanted in one place and unwanted in another (for example an account and an old guest row) stays.
    if (wantedEmails.has(email)) continue
    const known = kit.subscribers.get(email)
    if (known?.state === 'active') plan.actions.push({ type: 'unsubscribe', email, subscriberId: known.id })
  }
  return plan
}
