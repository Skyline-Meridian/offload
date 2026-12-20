/** The account details the profile page shows: the email, a pending change, and the newsletter choice. */
export type AccountSettings = {
  email: string
  pendingEmail: string | null
  isNewsletterOptedIn: boolean
  /** The box is ticked but the confirmation email has not been used yet, so nothing is sent. */
  isNewsletterPending: boolean
  isEmailVerified: boolean
}
