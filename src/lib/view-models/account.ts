/** The account details the profile page shows: the email, a pending change, and the newsletter choice. */
export type AccountSettings = {
  email: string
  pendingEmail: string | null
  isNewsletterOptedIn: boolean
  /** The box is ticked but the confirmation email has not been used yet, so nothing is sent. */
  isNewsletterPending: boolean
  /** Seconds left before the newsletter box can be changed again (it is locked for a few minutes after a change); 0 when free. */
  newsletterCooldownSeconds: number
  isEmailVerified: boolean
}
