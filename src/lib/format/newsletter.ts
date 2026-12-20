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
