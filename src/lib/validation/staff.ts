import { z } from 'zod'

import { emailSchema, passwordSchema } from '@/lib/validation/auth'
import { emptyToUndefined } from '@/lib/validation/fields'
import { identitySchema } from '@/lib/validation/player'

export const REASON_MAX = 500
export const BULK_MAX = 50
export const CONTACT_MESSAGE_MAX = 2000

/** A staff member's written reason for a rejection, suspension, unpublishing or closure. */
export const reasonSchema = z
  .string()
  .trim()
  .min(1, 'Write the reason.')
  .max(REASON_MAX, `Use at most ${REASON_MAX} characters.`)

export const idSchema = z.uuid()

/** What staff can change on a user: the fields of the user's own identity form, plus the email. */
export const staffUserEditSchema = identitySchema
  .pick({ firstName: true, lastName: true, dateOfBirth: true, nationalities: true, personalPhone: true, bio: true })
  .extend({ email: emailSchema })

/** What a staff member keeps on their own profile: name, phone and picture. */
export const ownProfileSchema = identitySchema.pick({
  firstName: true,
  lastName: true,
  personalPhone: true,
  profilePictureId: true,
})

export const changeEmailSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Enter your password.') })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' })

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password.'),
  confirmation: z.literal('DELETE', 'Type DELETE to confirm.'),
})

export const staffRoles = ['OFFLOAD_ADMIN', 'ADMINISTRATOR'] as const

export const staffInviteSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(60),
  lastName: z.string().trim().min(1, 'Last name is required.').max(60),
  email: emailSchema,
  role: z.enum(staffRoles, 'Choose a role.'),
})

/** Editing a staff member: everything the invitation had except the email, which cannot change. */
export const staffUpdateSchema = staffInviteSchema.omit({ email: true })

export const acceptInviteSchema = z
  .object({ token: z.string().min(20), password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' })

export const referenceTitles = {
  positions: 'Positions',
  'soft-skills': 'Soft skills',
  'game-skills': 'Game skills',
  qualifications: 'Qualifications',
  leagues: 'Leagues',
  industries: 'Industries',
} as const

export const referenceLists = [
  'positions',
  'soft-skills',
  'game-skills',
  'qualifications',
  'leagues',
  'industries',
] as const
export type ReferenceList = (typeof referenceLists)[number]

/** What one entry of each list is called, for the headings and buttons of the editor. */
export const referenceNouns: Record<ReferenceList, string> = {
  positions: 'position',
  'soft-skills': 'soft skill',
  'game-skills': 'game skill',
  qualifications: 'qualification',
  leagues: 'league',
  industries: 'industry',
}

const referenceListItemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9_-]+$/, 'Use lower case letters, numbers, hyphens and underscores.'),
  label: z.string().trim().min(1, 'Enter a label.').max(100),
  country: z.preprocess(emptyToUndefined, z.string().trim().length(2, 'Use a two-letter country code.').optional()),
  isNew: z.boolean(),
})

/** A whole reference list as the editor sends it: the active entries in order, then the retired ones in order. */
export const referenceListSchema = z
  .object({
    active: z.array(referenceListItemSchema).max(500),
    inactive: z.array(referenceListItemSchema).max(500),
  })
  .refine(
    (v) => new Set([...v.active, ...v.inactive].map((item) => item.id)).size === v.active.length + v.inactive.length,
    { message: 'Two entries have the same id.' },
  )
  .transform((v) => {
    const upper = <T extends { country?: string | undefined }>(item: T): T => ({
      ...item,
      country: item.country?.toUpperCase(),
    })
    return { active: v.active.map(upper), inactive: v.inactive.map(upper) }
  })

export const settingsSchema = z.object({
  emailFromName: z.string().trim().min(1).max(100),
  emailFromAddress: emailSchema,
  supportEmail: emailSchema,
  /** The staff who get the daily summary: user ids in one comma separated field (the multi select). May be empty. */
  summaryRecipients: z
    .string()
    .trim()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.uuid()).max(200)),
})

export const termsVersionSchema = z.object({ version: z.string().trim().min(1, 'Enter a version.').max(40) })

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Your name is required.').max(100),
  email: emailSchema,
  phone: z.string().trim().max(30, 'Use at most 30 characters.').optional(),
  message: z
    .string()
    .trim()
    .min(1, 'Write a message.')
    .max(CONTACT_MESSAGE_MAX, `Use at most ${CONTACT_MESSAGE_MAX} characters.`),
  website: z.string().optional(),
  captchaToken: z.string().optional(),
})
