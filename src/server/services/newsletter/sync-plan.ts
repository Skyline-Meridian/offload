import 'server-only'

import type { KitSubscriber, NewsletterAudience } from '@/server/integrations/newsletter'

/** A person who confirmed the newsletter in our database, and with which tag. */
export type WantedPerson = {
  email: string
  audience: NewsletterAudience
  firstName: string | null
  lastName: string | null
  /** When they last consented: the confirmation click, or ticking the box again. */
  consentAt: Date
  /** Which row stores the tag: the user or the guest. */
  ref: { userId: string } | { guestId: string }
}

/** What Kit holds, read once at the start of a run. */
export type KitState = {
  subscribers: Map<string, KitSubscriber>
  /** Addresses that carry the member tag and the guest tag. */
  tagged: Record<NewsletterAudience, Set<string>>
  /**
   * When a wanted person unsubscribed in Kit (null when Kit gave no date). An address missing here was not looked up,
   * so the run leaves that person for the next one.
   */
  canceledAt: Map<string, Date | null>
}

export type SyncAction =
  /** Make them active in Kit with their tag: not in Kit, not confirmed there, or they consented after leaving. */
  | { type: 'subscribe'; person: WantedPerson }
  /** Active in Kit but without the tag of their audience. */
  | { type: 'tag'; person: WantedPerson }
  /** Active in Kit with the tag of the other audience (a guest who registered, or the reverse). */
  | { type: 'untag'; email: string; subscriberId: number; audience: NewsletterAudience }
  /** Our database says unsubscribed (or removed, or never confirmed) but Kit still sends to them. */
  | { type: 'unsubscribe'; email: string; subscriberId: number }
  /** They unsubscribed in Kit after they last consented, so our database follows Kit. */
  | { type: 'accept-unsubscribe'; person: WantedPerson }

export type SyncPlan = {
  actions: SyncAction[]
  /** Wanted by us, but Kit has them as bounced or as a spam complaint, or the run did not look them up. Nothing is done. */
  blocked: { email: string; state: string }[]
  /** Already as they should be. */
  inSync: number
}

const other = (audience: NewsletterAudience): NewsletterAudience => (audience === 'member' ? 'guest' : 'member')

/**
 * Compares our database with Kit and says what needs to change. Two rules decide, and an unsubscribe always wins:
 * - Our database says unsubscribed, never confirmed or removed, and Kit still sends to them: unsubscribe them in Kit.
 * - Kit says unsubscribed and our database says subscribed: our database follows Kit, unless the person consented
 *   again after the date Kit unsubscribed them (then the Kit call to bring them back simply did not happen yet).
 * People are only added to Kit when our database holds their confirmation. A Kit subscriber we have no record of (for
 * example from another Kit form) is not ours to change.
 */
export function planNewsletterSync(wanted: WantedPerson[], unwanted: Set<string>, kit: KitState): SyncPlan {
  const plan: SyncPlan = { actions: [], blocked: [], inSync: 0 }
  const wantedEmails = new Set<string>()

  for (const person of wanted) {
    wantedEmails.add(person.email)
    const known = kit.subscribers.get(person.email)
    if (!known || known.state === 'inactive') {
      plan.actions.push({ type: 'subscribe', person })
      continue
    }
    if (known.state === 'cancelled') {
      const canceledAt = kit.canceledAt.get(person.email)
      if (canceledAt === undefined) plan.blocked.push({ email: person.email, state: known.state })
      // No date from Kit, or Kit's date is not before the consent: the unsubscribe is the newer choice.
      else if (canceledAt === null || canceledAt >= person.consentAt)
        plan.actions.push({ type: 'accept-unsubscribe', person })
      else plan.actions.push({ type: 'subscribe', person })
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
