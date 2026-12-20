import type {
  DocumentStatus,
  OrganisationStatus,
  OrganisationType,
  UserRole,
  UserStatus,
  VerificationStatus,
  VerificationSubject,
} from '@/generated/prisma/client'

/** Display shapes for the staff pages. Components never see Prisma types. */

export type QueueRow = {
  id: string
  subject: VerificationSubject
  /** Person's name for players and managers, organisation name for organisations. */
  name: string
  email: string | null
  /** Organisation the manager registered or claimed. */
  organisationName: string | null
  organisationType: OrganisationType | null
  isClaim: boolean
  submittedAt: Date
  duplicateName: string | null
  duplicateId: string | null
}

export type ChangeRow = {
  id: string
  organisationId: string
  organisationName: string
  requestedAt: Date
  changes: { label: string; before: string; after: string }[]
}

export type ReviewDocument = { fileId: string; mimeType: string; label: string }

export type ReviewHistoryItem = {
  id: string
  status: VerificationStatus
  decidedAt: Date | null
  reason: string | null
  subject: VerificationSubject
}

export type ReviewData = {
  id: string
  subject: VerificationSubject
  status: VerificationStatus
  submittedAt: Date
  isClaim: boolean
  person: {
    id: string
    name: string
    email: string
    role: UserRole
    documentStatus: DocumentStatus
    isEmailVerified: boolean
    dateOfBirth: Date | null
    nationalities: string[]
  } | null
  organisation: {
    id: string
    name: string
    type: OrganisationType
    status: OrganisationStatus
    country: string | null
    registrationNumber: string | null
    website: string | null
    city: string | null
    managers: string[]
  } | null
  duplicate: { id: string; name: string; city: string | null } | null
  documents: ReviewDocument[]
  history: ReviewHistoryItem[]
}

export type StaffUserRow = {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  documentStatus: DocumentStatus
  organisationName: string | null
  organisationType: OrganisationType | null
  /** The signup date: the original WordPress date for imported users. */
  joinedAt: Date
  isNewsletterOptedIn: boolean
  /** When the account first confirmed the newsletter by email; null while the box was never confirmed. */
  newsletterConfirmedAt: Date | null
  /** The Kit tag applied to the subscriber, or null when Kit does not have the person yet. */
  newsletterTag: string | null
}

export type NewsletterGuestRow = {
  id: string
  email: string
  name: string
  status: 'PENDING' | 'SUBSCRIBED' | 'UNSUBSCRIBED'
  /** The Kit tag applied to the subscriber, or null when Kit does not have the person yet. */
  kitTag: string | null
  /** When they confirmed, or asked for the newsletter when they have not confirmed yet. */
  at: Date
}

export type AuditRow = {
  id: string
  createdAt: Date
  action: string
  subjectType: string
  subjectId: string
  actorLabel: string
  actorId: string | null
  detail: string
}

export type StaffOrganisationRow = {
  id: string
  name: string
  type: OrganisationType
  status: OrganisationStatus
  country: string | null
  subscriptionStatus: string | null
  createdAt: Date
}
