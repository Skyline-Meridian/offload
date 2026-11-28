import type { DocumentStatus, MembershipStatus, OrganisationStatus, UserRole } from '@/generated/prisma/client'
import { routes } from '@/lib/routes'

export type ChecklistItem = { id: string; label: string; done: boolean; note?: string; href?: string }

export type StartFacts = {
  role: UserRole
  isEmailVerified: boolean
  documentStatus: DocumentStatus
  membershipStatus: MembershipStatus | null
  organisationStatus: OrganisationStatus | null
  hasSubscription: boolean
  /** Players only. */
  profilePercent: number | null
}

const documentNote: Record<DocumentStatus, string> = {
  NONE: 'Upload a photo or PDF of an identity document.',
  AWAITING_REVIEW: 'Offload is reviewing your document.',
  VERIFIED: 'Verified.',
  REJECTED: 'Your document was not approved. Upload a new one.',
  REVOKED: 'Your verification was withdrawn. Upload a new document.',
}

const organisationNote: Partial<Record<OrganisationStatus, string>> = {
  PENDING: 'Offload is reviewing your organisation.',
  REJECTED: 'Your organisation was not approved. Open it to see why.',
  UNPUBLISHED: 'Your organisation is unpublished.',
  BANNED: 'Your organisation is not available.',
}

/** What a player or manager still has to do, in the order they should do it (ADM-1.2). */
export function startChecklist(f: StartFacts): ChecklistItem[] {
  const items: ChecklistItem[] = [
    {
      id: 'email',
      label: 'Verify your email',
      done: f.isEmailVerified,
      href: routes.verification,
      note: f.isEmailVerified ? undefined : 'Use the link we sent you, or ask for a new one.',
    },
  ]
  if (f.role === 'PLAYER') {
    items.push(
      {
        id: 'identity',
        label: 'Verify your identity',
        done: f.documentStatus === 'VERIFIED',
        href: routes.verification,
        note: documentNote[f.documentStatus],
      },
      {
        id: 'profile',
        label: 'Complete your profile',
        done: (f.profilePercent ?? 0) >= 100,
        href: routes.profile,
        note: `${f.profilePercent ?? 0}% complete`,
      },
    )
  }
  if (f.role === 'MANAGER') {
    const hasOrganisation = f.membershipStatus === 'PENDING' || f.membershipStatus === 'ACTIVE'
    items.push(
      {
        id: 'organisation',
        label: 'Add or claim your organisation',
        done: hasOrganisation,
        href: routes.myOrganisation,
      },
      {
        id: 'identity',
        label: 'Verify your identity',
        done: f.documentStatus === 'VERIFIED',
        href: routes.verification,
        note: documentNote[f.documentStatus],
      },
      {
        id: 'published',
        label: 'Get your organisation approved',
        done: f.organisationStatus === 'PUBLISHED' && f.membershipStatus === 'ACTIVE',
        href: routes.myOrganisation,
        note: f.organisationStatus ? organisationNote[f.organisationStatus] : undefined,
      },
      {
        id: 'subscription',
        label: 'Subscribe to see applications and players',
        done: f.hasSubscription,
        href: routes.subscription,
      },
    )
  }
  return items
}
