import 'server-only'

import type { z } from 'zod'

import type { settingsSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { currentActor } from '@/server/context'
import { db, type Tx } from '@/server/db'

async function put(tx: Tx, key: string, value: string): Promise<void> {
  const updatedById = currentActor().actorId
  await tx.setting.upsert({ where: { key }, create: { key, value, updatedById }, update: { value, updatedById } })
}

/** Sender name and address, and the support address (ADM-13.1). */
export async function saveSettings(input: z.output<typeof settingsSchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    await put(tx, 'email.fromName', input.emailFromName)
    await put(tx, 'email.fromAddress', input.emailFromAddress)
    await put(tx, 'support.email', input.supportEmail)
    await audit(tx, { action: 'settings.saved', subjectType: 'Setting', subjectId: 'email' })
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
