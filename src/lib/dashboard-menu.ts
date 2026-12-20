import type { OrganisationType, UserRole } from '@/generated/prisma/client'
import type { Permission } from '@/lib/permissions'
import { routes } from '@/lib/routes'

/** What the menu needs to know about the signed-in user. */
export type MenuContext = {
  role: UserRole
  /** The type of the manager's organisation, for the items only some organisations have. */
  organisationType: OrganisationType | null
  isStaff: boolean
  permissions: ReadonlySet<Permission>
}

/** Names the sidebar maps to icons (`components/dashboard/menu-icons.ts`). */
export type MenuIcon =
  | 'dashboard'
  | 'profile'
  | 'organisation'
  | 'offers'
  | 'applications'
  | 'myApplications'
  | 'brands'
  | 'brandPlayers'
  | 'subscription'
  | 'messages'
  | 'notifications'
  | 'settings'
  | 'verifyUsers'
  | 'verifyOrganisations'
  | 'changes'
  | 'users'
  | 'newsletterGuests'
  | 'organisations'
  | 'discounts'
  | 'plans'
  | 'reference'
  | 'audit'
  | 'staffAccounts'
  | 'siteSettings'

export type MenuItem = {
  label: string
  href: string
  icon: MenuIcon
  count?: number
  /** Path that marks the item as the current page. Defaults to the link. */ match?: string
}
export type MenuSection = { id: string; label: string; items: MenuItem[] }

type Definition = {
  label: string
  href: string
  icon: MenuIcon
  show: (ctx: MenuContext) => boolean
  countKey?: string
  match?: string
}

const has = (permission: Permission) => (ctx: MenuContext) => ctx.permissions.has(permission)
const role =
  (...roles: UserRole[]) =>
  (ctx: MenuContext) =>
    roles.includes(ctx.role)

/**
 * One list per section, each item with one visible rule (ADM-1.1). Items whose condition is not met for a
 * manager (subscription) stay in the menu and lead to a page that explains the next step (ADM-1.6).
 */
const account: Definition[] = [
  { label: 'Dashboard', href: routes.dashboard, icon: 'dashboard', show: () => true },
  { label: 'My profile', href: routes.profile, icon: 'profile', show: () => true },
  { label: 'Organisation', href: routes.myOrganisation, icon: 'organisation', show: role('MANAGER') },
  { label: 'Offers', href: routes.myOffers, icon: 'offers', show: role('MANAGER') },
  { label: 'Applications', href: routes.applications, icon: 'applications', show: role('MANAGER') },
  { label: 'My applications', href: routes.myApplications, icon: 'myApplications', show: role('PLAYER') },
  { label: 'Brands', href: routes.myBrands, icon: 'brands', show: role('PLAYER') },
  {
    label: 'Brand players',
    href: routes.brandPlayers,
    icon: 'brandPlayers',
    show: (ctx) => ctx.role === 'MANAGER' && ctx.organisationType === 'BRAND',
  },
  { label: 'Subscription', href: routes.subscription, icon: 'subscription', show: role('MANAGER') },
  { label: 'Messages', href: routes.messages, icon: 'messages', show: () => true },
  { label: 'Notifications', href: routes.notifications, icon: 'notifications', show: () => true },
  { label: 'Settings', href: routes.settings, icon: 'settings', show: () => true },
]

const staff: Definition[] = [
  {
    label: 'Verify users',
    href: routes.staff.verifyUsers,
    icon: 'verifyUsers',
    show: has('verification.review'),
    countKey: 'users',
  },
  {
    label: 'Verify organisations',
    href: routes.staff.verifyOrganisations,
    icon: 'verifyOrganisations',
    show: has('verification.review'),
    countKey: 'organisations',
  },
  {
    label: 'Changes',
    href: routes.staff.changes,
    icon: 'changes',
    show: has('verification.review'),
    countKey: 'changes',
  },
  { label: 'Users', href: routes.staff.users, icon: 'users', show: has('users.view') },
  {
    label: 'Newsletter guests',
    href: routes.staff.newsletterGuests,
    icon: 'newsletterGuests',
    show: has('users.view'),
  },
  { label: 'Organisations', href: routes.staff.organisations, icon: 'organisations', show: has('organisations.view') },
  { label: 'Subscriptions', href: routes.staff.billing, icon: 'subscription', show: has('billing.view') },
  { label: 'Discount codes', href: routes.staff.discountCodes, icon: 'discounts', show: has('billing.view') },
  { label: 'Plans', href: routes.staff.plans, icon: 'plans', show: has('billing.view') },
  {
    label: 'Reference data',
    href: routes.staff.reference('positions'),
    icon: 'reference',
    show: has('reference.manage'),
    match: '/dashboard/staff/reference',
  },
  { label: 'Audit log', href: routes.staff.audit, icon: 'audit', show: has('audit.view') },
  { label: 'Staff accounts', href: routes.staff.staffAccounts, icon: 'staffAccounts', show: has('staff.manage') },
  { label: 'Site settings', href: routes.staff.settings, icon: 'siteSettings', show: has('settings.manage') },
]

export type MenuCounts = { users: number; organisations: number; changes: number }

function build(definitions: Definition[], ctx: MenuContext, counts?: MenuCounts): MenuItem[] {
  return definitions
    .filter((d) => d.show(ctx))
    .map((d) => {
      const count = d.countKey && counts ? counts[d.countKey as keyof MenuCounts] : undefined
      return {
        label: d.label,
        href: d.href,
        icon: d.icon,
        ...(d.match ? { match: d.match } : {}),
        ...(count ? { count } : {}),
      }
    })
}

export function buildMenu(ctx: MenuContext, counts?: MenuCounts): MenuSection[] {
  const sections: MenuSection[] = [{ id: 'account', label: 'My account', items: build(account, ctx) }]
  if (ctx.isStaff) sections.push({ id: 'staff', label: 'Staff', items: build(staff, ctx, counts) })
  return sections
}
