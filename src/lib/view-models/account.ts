/**
 * Where an account stands with the newsletter. `pending`: the box is ticked but the confirmation link has not been
 * used. `unsubscribed`: confirmed before, box empty now.
 */
export type NewsletterState = 'never' | 'pending' | 'subscribed' | 'unsubscribed'

/** The account details the profile page shows: the email, a pending change, and the newsletter choice. */
export type AccountSettings = {
  email: string
  pendingEmail: string | null
  newsletterState: NewsletterState
  /** Seconds left before the newsletter box can be changed again (it is locked for a few minutes after a change); 0 when free. */
  newsletterCooldownSeconds: number
  /** Only for `pending`: how many times the confirmation email was sent again today, of how many are allowed. */
  newsletterResends: { used: number; limit: number; hoursUntilReset: number } | null
  isEmailVerified: boolean
}
