import { NEWSLETTER_CONFIRM_DAYS } from '@/lib/constants'

/** Texts shared between pages and services: gate messages, empty states, common errors. */
export const messages = {
  genericError: 'Something went wrong. Please try again.',
  notAllowed: 'You cannot do this.',
  saved: 'Saved',
  lockedOut: 'Too many attempts. Try again in 15 minutes.',
  invalidLogin: 'The email or password is incorrect.',
  tooManyRequests: 'Too many requests. Please try again later.',
  playersNeedSubscription: 'You need to be subscribed to view and access the players database',
  loginRequired: 'Please log in to view this page.',
  verificationRequired: 'Your account must be verified before you can use this page.',
  noResults: 'No results found.',
} as const

/**
 * The newsletter texts: the block on the account page (one text for each state), what happens after each save, the
 * sign-up forms and the confirmation page.
 */
export const newsletterTexts = {
  /** The block on the account page, by state. `locked` replaces the state text for a few minutes after a change. */
  block: {
    checkbox: 'Send me the Offload newsletter',
    save: 'Save',
    /** The button shows how many resends were used today, for example "Resend Confirmation Email (1/3)". */
    resend: (used: number, limit: number): string => `Resend Confirmation Email (${used}/${limit})`,
    resendUsedUp: (limit: number, hoursUntilReset: number): string =>
      `You have used all ${limit} resends for today. You can ask again in about ${hoursUntilReset} ${hoursUntilReset === 1 ? 'hour' : 'hours'}.`,
    cancel: 'Cancel',
    never: 'You are missing our newsletters!',
    pending: (email: string): string =>
      `We've sent a confirmation link to ${email}. Please click the link and confirm email to start receiving Offload newsletter. The link is valid for ${NEWSLETTER_CONFIRM_DAYS} days. If it did not arrive, check your spam folder or ask for a new one.`,
    subscribed:
      'You are subscribed to Offload newsletter. To stop it, clear the checkbox and Save, or use the unsubscribe link at the bottom of any newsletter.',
    unsubscribed:
      'You are unsubscribed. You do not get the Offload newsletter. Tick the box and save to start receiving Offload newsletter again.',
    locked: (countdown: string): string =>
      `You changed your newsletter settings recently. To prevent accidental repeated switching while we update our mailing list, you can change this again in ${countdown}.`,
  },
  /** What the person sees after pressing Save or the resend button. */
  after: {
    confirmationSent:
      'Check your inbox. We have sent you a link to confirm. You will not get the newsletter until you click it.',
    subscribedAgain: (email: string): string => `You are subscribed again. The newsletter will go to ${email}.`,
    unsubscribed: 'You are unsubscribed. You will not get any more newsletters.',
    cancelled: 'Cancelled. You are not subscribed, and the confirmation link no longer works.',
    resent: (email: string): string => `Email sent to ${email}. Use the newest link. Earlier links no longer work.`,
  },
  errors: {
    changedRecently: (countdown: string): string =>
      `You changed this a moment ago. You can change it again in ${countdown}.`,
    resendLimit: 'You have asked for this email too many times today. Please try again tomorrow.',
    notWaiting: 'There is no newsletter confirmation waiting.',
  },
  registerCheckbox: 'Subscribe to the Offload newsletter (we will email you a link to confirm)',
  footerThanks: 'Thank you. Check your inbox and click the link to confirm.',
  /** The page the confirmation link opens. */
  confirmPage: {
    title: 'Confirm your subscription',
    introGuest: 'Add your name if you like. Both names are optional.',
    introMember: 'Press the button to start receiving the newsletter.',
    button: 'Confirm subscription',
    success: 'You are subscribed. Thank you. The newsletter will come to your inbox.',
    invalid:
      'This link has expired or was already used. If you have an account, open your account and ask for a new email. Otherwise sign up again in the footer.',
  },
} as const
