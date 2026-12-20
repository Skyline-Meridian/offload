import { NEWSLETTER_CHANGE_COOLDOWN } from '@/lib/constants'

/**
 * How the staff pages describe the newsletter choice of an account. Nobody is subscribed until they click the link in
 * our confirmation email. The tag is the Kit tag we applied; without it, Kit does not have the person yet (the call has
 * not run, or Kit is not connected).
 */
export function newsletterStatusLabel(isOptedIn: boolean, confirmedAt: Date | null, tag: string | null): string {
  if (!isOptedIn) return confirmedAt ? 'Unsubscribed' : 'Not subscribed'
  if (!confirmedAt) return 'Waiting for confirmation'
  return tag ? `Subscribed (${tag})` : 'Subscribed (not in Kit yet)'
}

/** Whole seconds left before the newsletter box in the account can be changed again; 0 when it is free. */
export function newsletterCooldownSeconds(changedAt: Date | null, now: Date): number {
  if (!changedAt) return 0
  const left = Math.ceil((changedAt.getTime() + NEWSLETTER_CHANGE_COOLDOWN * 1000 - now.getTime()) / 1000)
  return Math.min(Math.max(left, 0), NEWSLETTER_CHANGE_COOLDOWN)
}

/** 272 seconds as "4:32". */
export function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}
