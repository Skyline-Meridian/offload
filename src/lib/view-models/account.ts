/** The account details the profile page shows: the email, a pending change, and the newsletter choice. */
export type AccountSettings = {
  email: string
  pendingEmail: string | null
  isNewsletterOptedIn: boolean
  isEmailVerified: boolean
}
