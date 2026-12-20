/** Every internal link goes through here, so a path changes in one place. */
export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  checkEmail: '/check-email',
  dashboard: '/dashboard',
  players: '/players',
  player: (id: string) => `/players/${id}`,
  clubs: '/clubs',
  club: (slug: string) => `/clubs/${slug}`,
  unions: '/unions',
  union: (slug: string) => `/unions/${slug}`,
  institutions: '/colleges-universities',
  institution: (slug: string) => `/colleges-universities/${slug}`,
  brands: '/brands',
  brand: (slug: string) => `/brands/${slug}`,
  /** Directory page of a type. */
  orgDirectory: (type: 'CLUB' | 'UNION' | 'INSTITUTION' | 'BRAND') =>
    `/${{ CLUB: 'clubs', UNION: 'unions', INSTITUTION: 'colleges-universities', BRAND: 'brands' }[type]}`,
  /** Public page of an organisation. */
  orgPage: (type: 'CLUB' | 'UNION' | 'INSTITUTION' | 'BRAND', slug: string) =>
    `/${{ CLUB: 'clubs', UNION: 'unions', INSTITUTION: 'colleges-universities', BRAND: 'brands' }[type]}/${slug}`,
  myOrganisation: '/dashboard/organisation',
  subscription: '/dashboard/subscription',
  billingSuccess: '/billing/success',
  myOffers: '/dashboard/offers',
  /** The Create an offer tab of the offers page, with an offer open for editing. */
  editOffer: (id: string) => `/dashboard/offers?tab=create&edit=${id}`,
  myApplications: '/dashboard/my-applications',
  /** A player's brand requests and brands. */
  myBrands: '/dashboard/brands',
  /** The players of a brand organisation. */
  brandPlayers: '/dashboard/brand-players',
  applications: '/dashboard/applications',
  about: '/about',
  refundPolicy: '/refund-policy',
  offers: '/offers',
  offer: (id: string) => `/offers/${id}`,
  messages: '/messages',
  notifications: '/dashboard/notifications',
  pricing: '/pricing',
  contact: '/contact',
  terms: '/terms-and-conditions',
  privacy: '/privacy-policy',
  cookies: '/cookie-policy',
  media: (fileId: string, variant: string) => `/media/${fileId}/${variant}`,
  file: (fileId: string) => `/files/${fileId}`,
  profile: '/dashboard/profile',
  /** Email and identity document status: the right column of the profile page. */
  verification: '/dashboard/profile#verification',
  settings: '/dashboard/settings',
  acceptTerms: '/accept-terms',
  acceptInvite: '/accept-invite',
  confirmEmail: '/confirm-email',
  /** The page the link in the newsletter confirmation email opens. A button on it confirms. */
  newsletterConfirm: '/newsletter/confirm',
  staff: {
    verifyUsers: '/dashboard/staff/verify-users',
    verifyOrganisations: '/dashboard/staff/verify-organisations',
    changes: '/dashboard/staff/changes',
    review: (requestId: string) => `/dashboard/staff/review/${requestId}`,
    users: '/dashboard/staff/users',
    user: (id: string) => `/dashboard/staff/users/${id}`,
    newsletterGuests: '/dashboard/staff/newsletter-guests',
    organisations: '/dashboard/staff/organisations',
    organisation: (id: string) => `/dashboard/staff/organisations/${id}`,
    offer: (id: string) => `/dashboard/staff/offers/${id}`,
    billing: '/dashboard/staff/billing/subscriptions',
    subscription: (id: string) => `/dashboard/staff/billing/subscriptions/${id}`,
    discountCodes: '/dashboard/staff/billing/discount-codes',
    plans: '/dashboard/staff/billing/plans',
    reference: (list: string) => `/dashboard/staff/reference/${list}`,
    audit: '/dashboard/staff/audit',
    staffAccounts: '/dashboard/staff/staff-accounts',
    settings: '/dashboard/staff/settings',
  },
} as const

/** Returns `next` only when it is a safe internal path, otherwise the fallback. */
export function safeNextPath(next: string | null | undefined, fallback: string = routes.dashboard): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback
  return next
}

export function loginWithNext(next: string): string {
  return `${routes.login}?next=${encodeURIComponent(next)}`
}
