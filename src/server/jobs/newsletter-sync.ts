import 'server-only'

import { NEWSLETTER_TAGS } from '@/lib/constants'
import { db } from '@/server/db'
import { env } from '@/server/env'
import {
  addKitTag,
  getKitCanceledAt,
  kitIsLive,
  kitPause,
  KIT_WRITE_PAUSE_MS,
  listKitSubscribers,
  listKitTagMembers,
  newsletterTagIds,
  removeKitTag,
  subscribeToNewsletter,
  unsubscribeKitSubscriber,
} from '@/server/integrations/newsletter'
import { errorInfo, log } from '@/server/log'
import { planNewsletterSync, type SyncAction, type WantedPerson } from '@/server/services/newsletter/sync-plan'

/** The most Kit writes one run makes. The rest waits for the next run, so a long list never hits Kit's rate limit. */
const MAX_WRITES = 150
/** The most unsubscribe dates one run reads from Kit. Anyone left over is handled by the next run. */
const MAX_CANCEL_LOOKUPS = 100
/**
 * If a run would unsubscribe more than this many people at once (in Kit, or in our database to follow Kit), something
 * is probably wrong, so it unsubscribes nobody and logs it.
 */
const MAX_UNSUBSCRIBES = 25

const lower = (email: string): string => email.trim().toLowerCase()

/**
 * Daily safety net between our database and Kit. An unsubscribe always wins:
 * - unsubscribed (or never confirmed, or removed) in our database but still active in Kit: unsubscribed in Kit;
 * - unsubscribed in Kit but subscribed in our database: our database follows Kit, unless the person consented again
 *   after the date Kit unsubscribed them, in which case the Kit call that should have brought them back is made.
 * Only people whose confirmation we hold are ever added to Kit, so this job never subscribes anyone who has not
 * confirmed, and it leaves Kit subscribers we have no record of alone. It also fixes tags and retries a confirmation
 * that did not reach Kit. The tag Kit holds is written back to the user or guest row. Safe to run twice.
 */
export async function newsletterSync(): Promise<Record<string, number | string | boolean>> {
  if (!env.KIT_API_KEY) return { skipped: 'no Kit key' }
  if (!kitIsLive()) return { skipped: 'not live' }
  const tagIds = newsletterTagIds()
  if (!tagIds.member || !tagIds.guest) return { skipped: 'Kit tags are not set' }

  // Our side. An account counts once it confirmed; a ticked box nobody confirmed yet is not a subscription.
  const [confirmedUsers, otherUsers, subscribedGuests, goneGuests] = await Promise.all([
    db.user.findMany({
      where: { isNewsletterOptedIn: true, newsletterConfirmedAt: { not: null }, status: { not: 'DELETED' } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        newsletterConsentAt: true,
        newsletterConfirmedAt: true,
      },
    }),
    db.user.findMany({
      where: { OR: [{ isNewsletterOptedIn: false }, { newsletterConfirmedAt: null }], status: { not: 'DELETED' } },
      select: { email: true },
    }),
    db.newsletterGuest.findMany({
      where: { status: 'SUBSCRIBED', deletedAt: null },
      select: { id: true, email: true, firstName: true, lastName: true, confirmedAt: true, requestedAt: true },
    }),
    db.newsletterGuest.findMany({
      where: { OR: [{ status: 'UNSUBSCRIBED' }, { deletedAt: { not: null } }] },
      select: { email: true },
    }),
  ])
  const wanted: WantedPerson[] = [
    ...confirmedUsers.map((u) => ({
      email: lower(u.email),
      audience: 'member' as const,
      firstName: u.firstName,
      lastName: u.lastName,
      consentAt: u.newsletterConsentAt ?? u.newsletterConfirmedAt ?? new Date(0),
      ref: { userId: u.id },
    })),
    ...subscribedGuests.map((g) => ({
      email: lower(g.email),
      audience: 'guest' as const,
      firstName: g.firstName,
      lastName: g.lastName,
      consentAt: g.confirmedAt ?? g.requestedAt,
      ref: { guestId: g.id },
    })),
  ]
  const unwanted = new Set([...otherUsers, ...goneGuests].map((p) => lower(p.email)))

  // Kit's side.
  const [subscribers, memberTagged, guestTagged] = await Promise.all([
    listKitSubscribers(),
    listKitTagMembers(tagIds.member),
    listKitTagMembers(tagIds.guest),
  ])

  // Only a person we hold consent for who is unsubscribed in Kit needs a date: it says which choice is newer.
  const canceledAt = new Map<string, Date | null>()
  let lookupsFailed = 0
  for (const person of wanted) {
    const known = subscribers.get(person.email)
    if (known?.state !== 'cancelled' || canceledAt.size >= MAX_CANCEL_LOOKUPS) continue
    try {
      canceledAt.set(person.email, await getKitCanceledAt(known.id))
    } catch (error) {
      lookupsFailed += 1
      log.error('newsletter sync: could not read an unsubscribe date', errorInfo(error))
    }
    await kitPause(KIT_WRITE_PAUSE_MS)
  }

  const kit = { subscribers, tagged: { member: memberTagged, guest: guestTagged }, canceledAt }
  const plan = planNewsletterSync(wanted, unwanted, kit)

  let actions: SyncAction[] = plan.actions
  let unsubscribesHeldBack = 0
  const unsubscribes = actions.filter((a) => a.type === 'unsubscribe' || a.type === 'accept-unsubscribe').length
  if (unsubscribes > MAX_UNSUBSCRIBES) {
    unsubscribesHeldBack = unsubscribes
    actions = actions.filter((a) => a.type !== 'unsubscribe' && a.type !== 'accept-unsubscribe')
    log.warn('newsletter sync: too many unsubscribes at once, none were made', { unsubscribes })
  }
  const remaining = Math.max(0, actions.length - MAX_WRITES)
  actions = actions.slice(0, MAX_WRITES)

  // Apply. A failure on one person does not stop the others.
  const done = { subscribe: 0, tag: 0, untag: 0, unsubscribe: 0, 'accept-unsubscribe': 0, failed: 0 }
  const fixed = new Set<string>()
  const followedKit = new Set<string>()
  for (const action of actions) {
    try {
      if (action.type === 'accept-unsubscribe') {
        // No Kit call: Kit already has the person unsubscribed, so only our database changes.
        if ('userId' in action.person.ref) {
          await db.user.update({
            where: { id: action.person.ref.userId },
            data: { isNewsletterOptedIn: false, newsletterTag: null },
          })
        } else {
          await db.newsletterGuest.update({
            where: { id: action.person.ref.guestId },
            data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date(), kitTag: null, confirmTokenHash: null },
          })
        }
        followedKit.add(action.person.email)
        done['accept-unsubscribe'] += 1
        continue
      }
      if (action.type === 'subscribe') {
        const result = await subscribeToNewsletter(action.person, action.person.audience)
        if (result.tag) fixed.add(action.person.email)
      } else if (action.type === 'tag') {
        await addKitTag(action.person.email, action.person.audience)
        fixed.add(action.person.email)
      } else if (action.type === 'untag') {
        await removeKitTag(action.subscriberId, action.audience)
      } else {
        await unsubscribeKitSubscriber(action.subscriberId)
      }
      done[action.type] += 1
    } catch (error) {
      done.failed += 1
      log.error('newsletter sync: a change failed', { action: action.type, ...errorInfo(error) })
    }
    await kitPause(KIT_WRITE_PAUSE_MS)
  }

  // Write back what Kit holds: the tag for people who are in Kit as they should be, nothing for the others.
  const asWanted = (audience: 'member' | 'guest'): string[] =>
    wanted
      .filter((p) => p.audience === audience && !followedKit.has(p.email))
      .filter((p) => {
        // Fixed in this run (added or tagged), or already active in Kit with the tag.
        const known = kit.subscribers.get(p.email)
        return fixed.has(p.email) || (known?.state === 'active' && kit.tagged[audience].has(p.email))
      })
      .map((p) => p.email)
  await Promise.all([
    db.user.updateMany({
      where: {
        email: { in: asWanted('member') },
        OR: [{ newsletterTag: null }, { newsletterTag: { not: NEWSLETTER_TAGS.member } }],
      },
      data: { newsletterTag: NEWSLETTER_TAGS.member },
    }),
    db.newsletterGuest.updateMany({
      where: { email: { in: asWanted('guest') }, OR: [{ kitTag: null }, { kitTag: { not: NEWSLETTER_TAGS.guest } }] },
      data: { kitTag: NEWSLETTER_TAGS.guest },
    }),
    db.user.updateMany({
      where: { isNewsletterOptedIn: false, newsletterTag: { not: null } },
      data: { newsletterTag: null },
    }),
    db.user.updateMany({
      where: { email: { in: plan.blocked.map((b) => b.email) }, newsletterTag: { not: null } },
      data: { newsletterTag: null },
    }),
    db.newsletterGuest.updateMany({
      where: {
        OR: [{ status: { not: 'SUBSCRIBED' } }, { email: { in: plan.blocked.map((b) => b.email) } }],
        kitTag: { not: null },
      },
      data: { kitTag: null },
    }),
  ])

  return {
    wanted: wanted.length,
    inSync: plan.inSync,
    subscribed: done.subscribe,
    tagged: done.tag,
    untagged: done.untag,
    unsubscribed: done.unsubscribe,
    followedKitUnsubscribe: done['accept-unsubscribe'],
    failed: done.failed + lookupsFailed,
    waitingOrBlocked: plan.blocked.length,
    laterRun: remaining,
    unsubscribesHeldBack,
  }
}
