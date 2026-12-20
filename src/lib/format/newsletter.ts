/**
 * How the staff pages describe a newsletter subscription. The tag is the Kit tag we applied; without it, Kit does not
 * have the person yet (the call has not run, or Kit is not connected).
 */
export function newsletterStatusLabel(isSubscribed: boolean, tag: string | null): string {
  if (!isSubscribed) return 'Not subscribed'
  return tag ? `Subscribed (${tag})` : 'Subscribed (not in Kit yet)'
}
