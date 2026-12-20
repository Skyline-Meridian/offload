import 'server-only'

import { NEWSLETTER_TAGS } from '@/lib/constants'
import { db } from '@/server/db'
import { env } from '@/server/env'
import {
  addKitTag,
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
/** If a run would unsubscribe more than this many people at once, something is probably wrong, so it unsubscribes nobody. */
const MAX_UNSUBSCRIBES = 25

const lower = (email: string): string => email.trim().toLowerCase()

/**
 * Daily: makes Kit follow our database. People who should get the newsletter are added to Kit with their tag, a guest
 * who became a member swaps tags, and people who should not get it are unsubscribed. Someone who unsubscribed in Kit is
 * left alone (Kit only brings them back through its own confirmation email), and so is anyone we have no record of.
 * The tag Kit holds is written back to the user or guest row. Safe to run twice.
 */
export async function newsletterSync(): Promise<Record<string, number | string | boolean>> {
  if (!env.KIT_API_KEY) return { skipped: 'no Kit key' }
  if (!kitIsLive()) return { skipped: 'not live' }
  const tagIds = newsletterTagIds()
  if (!tagIds.member || !tagIds.guest) return { skipped: 'Kit tags are not set' }

  // Our side.
  const [optedInUsers, otherUsers, subscribedGuests, goneGuests] = await Promise.all([
    db.user.findMany({
      where: { isNewsletterOptedIn: true, status: { not: 'DELETED' } },
      select: { id: true, email: true, firstName: true, lastName: true },
    }),
    db.user.findMany({
      where: { isNewsletterOptedIn: false, status: { not: 'DELETED' } },
      select: { email: true },
    }),
    db.newsletterGuest.findMany({
      where: { status: 'SUBSCRIBED', deletedAt: null },
      select: { id: true, email: true, firstName: true, lastName: true },
    }),
    db.newsletterGuest.findMany({
      where: { OR: [{ status: 'UNSUBSCRIBED' }, { deletedAt: { not: null } }] },
      select: { email: true },
    }),
  ])
  const wanted: WantedPerson[] = [
    ...optedInUsers.map((u) => ({
      email: lower(u.email),
      audience: 'member' as const,
      firstName: u.firstName,
      lastName: u.lastName,
      ref: { userId: u.id },
    })),
    ...subscribedGuests.map((g) => ({
      email: lower(g.email),
      audience: 'guest' as const,
      firstName: g.firstName,
      lastName: g.lastName,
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
  const kit = { subscribers, tagged: { member: memberTagged, guest: guestTagged } }
  const plan = planNewsletterSync(wanted, unwanted, kit)

  let actions: SyncAction[] = plan.actions
  let unsubscribesHeldBack = 0
  const unsubscribes = actions.filter((a) => a.type === 'unsubscribe').length
  if (unsubscribes > MAX_UNSUBSCRIBES) {
    unsubscribesHeldBack = unsubscribes
    actions = actions.filter((a) => a.type !== 'unsubscribe')
    log.warn('newsletter sync: too many unsubscribes at once, none were made', { unsubscribes })
  }
  const remaining = Math.max(0, actions.length - MAX_WRITES)
  actions = actions.slice(0, MAX_WRITES)

  // Apply. A failure on one person does not stop the others.
  const done = { subscribe: 0, tag: 0, untag: 0, unsubscribe: 0, failed: 0 }
  const fixed = new Set<string>()
  for (const action of actions) {
    try {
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
      .filter((p) => p.audience === audience)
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
    failed: done.failed,
    waitingForTheirConfirmation: plan.blocked.length,
    laterRun: remaining,
    unsubscribesHeldBack,
  }
}
