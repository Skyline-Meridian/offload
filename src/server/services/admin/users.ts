import 'server-only'

import { randomBytes } from 'node:crypto'

import type { z } from 'zod'

import { HOUR } from '@/lib/constants'
import { DomainError } from '@/lib/errors'
import { routes } from '@/lib/routes'
import type { staffUserEditSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { auth } from '@/server/auth'
import { db } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'

/** Staff edit a user. The change applies at once and never changes the verification state (ADM-7.2). */
export async function updateUserAsStaff(userId: string, input: z.output<typeof staffUserEditSchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } })
    if (!user || user.status === 'DELETED') throw new DomainError('not-found', 'This user was not found.')
    if (
      input.email !== user.email &&
      (await tx.user.findUnique({ where: { email: input.email }, select: { id: true } }))
    ) {
      throw new DomainError('email-taken', 'Another account already uses this email address.')
    }
    const changed: string[] = []
    const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
    for (const key of [
      'email',
      'firstName',
      'lastName',
      'dateOfBirth',
      'nationalities',
      'personalPhone',
      'bio',
    ] as const) {
      if (!same(user[key], input[key])) changed.push(key)
    }
    await tx.user.update({
      where: { id: userId },
      data: {
        email: input.email,
        name: `${input.firstName} ${input.lastName}`,
        firstName: input.firstName,
        lastName: input.lastName,
        dateOfBirth: input.dateOfBirth,
        nationalities: input.nationalities,
        personalPhone: input.personalPhone ?? null,
        bio: input.bio ?? null,
        ...(input.email !== user.email ? { pendingEmail: null } : {}),
      },
    })
    await audit(tx, {
      action: 'user.updated-by-staff',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { changedFields: changed.join(',') },
      before: { dateOfBirth: user.dateOfBirth, nationalities: user.nationalities },
      after: { dateOfBirth: input.dateOfBirth, nationalities: input.nationalities },
    })
  })
}

/**
 * Staff send a password reset link to a user (ADM-7.2). Better Auth's own endpoint needs a reCAPTCHA token,
 * so the token is stored the same way the endpoint does and the email is queued here.
 */
export async function sendPasswordResetLink(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, firstName: true, status: true, account: { select: { id: true } } },
  })
  if (!user || user.status !== 'ACTIVE') throw new DomainError('not-found', 'This user was not found.')
  const context = await auth.$context
  const token = randomBytes(24).toString('base64url')
  await context.internalAdapter.createVerificationValue({
    value: user.id,
    identifier: `reset-password:${token}`,
    expiresAt: new Date(Date.now() + HOUR * 1000),
  })
  await db.$transaction(async (tx) => {
    await sendEmail(tx, {
      type: 'auth.reset-password',
      to: user.email,
      userId: user.id,
      variables: { firstName: user.firstName ?? 'there', link: `${env.APP_URL}${routes.resetPassword}?token=${token}` },
    })
    await audit(tx, {
      action: 'user.reset-link-sent',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
    })
  })
}
