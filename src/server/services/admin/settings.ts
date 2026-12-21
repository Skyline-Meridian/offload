import 'server-only'

import type { z } from 'zod'

import type { Prisma } from '@/generated/prisma/client'
import { DomainError } from '@/lib/errors'
import type { settingsSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { currentActor } from '@/server/context'
import { db, type Tx } from '@/server/db'

/** The setting that holds the ids of the staff who get the daily summary. Not set: every active staff member gets it. */
export const SUMMARY_RECIPIENTS_KEY = 'staff.summaryRecipients'

async function put(tx: Tx, key: string, value: Prisma.InputJsonValue): Promise<void> {
  const updatedById = currentActor().actorId
  await tx.setting.upsert({ where: { key }, create: { key, value, updatedById }, update: { value, updatedById } })
}

/**
 * Sender name and address, the support address (ADM-13.1) and who gets the daily staff summary (ADM-4.10). The
 * recipients must be active staff; an empty list means nobody gets the summary.
 */
export async function saveSettings(input: z.output<typeof settingsSchema>): Promise<void> {
  const recipients = [...new Set(input.summaryRecipients)]
  await db.$transaction(async (tx) => {
    const valid = await tx.user.count({
      where: { id: { in: recipients }, role: { in: ['ADMINISTRATOR', 'OFFLOAD_ADMIN'] }, status: 'ACTIVE' },
    })
    if (valid !== recipients.length)
      throw new DomainError('bad-recipient', 'Choose the people for the daily summary from the list.')
    await put(tx, 'email.fromName', input.emailFromName)
    await put(tx, 'email.fromAddress', input.emailFromAddress)
    await put(tx, 'support.email', input.supportEmail)
    await put(tx, SUMMARY_RECIPIENTS_KEY, recipients)
    await audit(tx, {
      action: 'settings.saved',
      subjectType: 'Setting',
      subjectId: 'email',
      data: { summaryRecipients: recipients.length },
    })
  })
}

/** A new terms version: every user sees the "accept" banner until they accept it (ADM-13.2). */
export async function publishTermsVersion(version: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await put(tx, 'terms.version', version)
    await put(tx, 'terms.updatedAt', new Date().toISOString())
    await audit(tx, {
      action: 'settings.terms-version',
      subjectType: 'Setting',
      subjectId: 'terms.version',
      data: { version },
    })
  })
}
