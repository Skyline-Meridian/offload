import 'server-only'

import { createHash, randomBytes } from 'node:crypto'

import type { z } from 'zod'

import { DAY } from '@/lib/constants'
import { DomainError } from '@/lib/errors'
import { messages } from '@/lib/messages'
import { isStaffRole } from '@/lib/permissions'
import { routes } from '@/lib/routes'
import type { staffInviteSchema, staffUpdateSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { hashPassword } from '@/server/auth/passwords'
import { db, type Tx } from '@/server/db'
import { sendEmail } from '@/server/email/send'
import { env } from '@/server/env'
import { hit } from '@/server/rate-limit'
import { notifyRealtime } from '@/server/realtime-notify'
import { deleteAccount } from '@/server/services/accounts/delete'
import { assertNotLastAdministrator } from '@/server/services/accounts/guards'
import { withdrawOpenApplicationsFor } from '@/server/services/applications'
import { listPlayer, unlistPlayer } from '@/server/services/players/listing'
import { getSetting } from '@/server/settings'

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')
const INVITE_DAYS = 7

type StaffRole = 'OFFLOAD_ADMIN' | 'ADMINISTRATOR'

async function issueInvite(tx: Tx, user: { id: string; email: string; firstName: string | null }): Promise<void> {
  await tx.token.deleteMany({ where: { userId: user.id, type: 'STAFF_INVITE', usedAt: null } })
  const token = randomBytes(32).toString('base64url')
  await tx.token.create({
    data: {
      type: 'STAFF_INVITE',
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + INVITE_DAYS * DAY * 1000),
    },
  })
  await sendEmail(tx, {
    type: 'auth.staff-invite',
    to: user.email,
    userId: user.id,
    variables: { firstName: user.firstName ?? 'there', link: `${env.APP_URL}${routes.acceptInvite}?token=${token}` },
  })
}

/** An Administrator invites a new staff member by email. The link lets them choose a password (ADM-4.2). */
export async function inviteStaff(actorId: string, input: z.output<typeof staffInviteSchema>): Promise<void> {
  if (!(await hit('staffInviteUser', actorId)).allowed) throw new DomainError('rate-limited', messages.tooManyRequests)
  const terms = (await getSetting<string>('terms.version')) ?? '1'
  await db.$transaction(async (tx) => {
    if (await tx.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
      throw new DomainError(
        'email-taken',
        'A user with this email already exists. Promote them from the users list instead.',
      )
    }
    const user = await tx.user.create({
      data: {
        email: input.email,
        name: `${input.firstName} ${input.lastName}`,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
        isEmailVerified: false,
        termsVersion: terms,
        termsAcceptedAt: new Date(),
      },
    })
    await issueInvite(tx, user)
    await audit(tx, {
      action: 'staff.invited',
      subjectType: 'User',
      subjectId: user.id,
      relatedUserIds: [user.id],
      data: { role: input.role },
    })
  })
}

export async function resendInvite(userId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, role: true, status: true, account: { select: { id: true } } },
    })
    if (!user || (user.role !== 'ADMINISTRATOR' && user.role !== 'OFFLOAD_ADMIN') || user.account) {
      throw new DomainError('bad-state', 'This invitation cannot be sent again.')
    }
    await issueInvite(tx, user)
    await audit(tx, { action: 'staff.invite-resent', subjectType: 'User', subjectId: userId, relatedUserIds: [userId] })
  })
}

export type InviteCheck = { ok: true; firstName: string } | { ok: false }

export async function checkInvite(token: string): Promise<InviteCheck> {
  const row = await db.token.findUnique({
    where: { tokenHash: sha256(token) },
    select: { type: true, usedAt: true, expiresAt: true, user: { select: { firstName: true, status: true } } },
  })
  if (!row || row.type !== 'STAFF_INVITE' || row.usedAt || row.expiresAt < new Date() || row.user.status !== 'ACTIVE')
    return { ok: false }
  return { ok: true, firstName: row.user.firstName ?? '' }
}

/** Sets the password, marks the email as verified and the invitation as used. Returns the address so the caller can sign in. */
export async function acceptInvite(token: string, password: string): Promise<string> {
  const hash = await hashPassword(password)
  return db.$transaction(async (tx) => {
    const row = await tx.token.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { select: { id: true, email: true, role: true, status: true } } },
    })
    if (
      !row ||
      row.type !== 'STAFF_INVITE' ||
      row.usedAt ||
      row.expiresAt < new Date() ||
      row.user.status !== 'ACTIVE'
    ) {
      throw new DomainError(
        'bad-invite',
        'This invitation is invalid or has expired. Ask an Administrator to send a new one.',
      )
    }
    await tx.account.upsert({
      where: { userId: row.user.id },
      create: { userId: row.user.id, accountId: row.user.id, providerId: 'credential', password: hash },
      update: { password: hash },
    })
    await tx.user.update({ where: { id: row.user.id }, data: { isEmailVerified: true, emailVerifiedAt: new Date() } })
    await tx.token.update({ where: { id: row.id }, data: { usedAt: new Date() } })
    await audit(tx, {
      action: 'staff.invite-accepted',
      subjectType: 'User',
      subjectId: row.user.id,
      relatedUserIds: [row.user.id],
    })
    return row.user.email
  })
}

async function endSessions(tx: Tx, userId: string): Promise<void> {
  await tx.session.deleteMany({ where: { userId } })
  await notifyRealtime(tx, { type: 'session.revoked', userId })
}

/** A player or manager becomes staff. Their earlier role is kept so they can return (ADM-4.2). */
export async function promoteToStaff(userId: string, role: StaffRole): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true, status: true } })
    if (!user || user.status !== 'ACTIVE') throw new DomainError('not-found', 'This user was not found.')
    if (user.role !== 'PLAYER' && user.role !== 'MANAGER')
      throw new DomainError('bad-state', 'This user is already staff.')
    await tx.user.update({ where: { id: userId }, data: { previousRole: user.role, role } })
    if (user.role === 'PLAYER') {
      await unlistPlayer(tx, userId)
      await withdrawOpenApplicationsFor(tx, userId)
    }
    await endSessions(tx, userId)
    await audit(tx, {
      action: 'staff.promoted',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { from: user.role, to: role },
    })
  })
}

/**
 * An Administrator edits a staff member: the name and the role. The email stays as it is. A role change ends the
 * person's sessions, so nobody can change their own role, and the last Administrator cannot be moved down (ADM-4.3).
 */
export async function updateStaff(
  actorId: string,
  userId: string,
  input: z.output<typeof staffUpdateSchema>,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true } })
    if (user?.role !== 'ADMINISTRATOR' && user?.role !== 'OFFLOAD_ADMIN')
      throw new DomainError('bad-state', 'This user is not staff.')
    const roleChanged = user.role !== input.role
    if (roleChanged) {
      if (userId === actorId) throw new DomainError('own-role', 'You cannot change your own role.')
      if (user.role === 'ADMINISTRATOR') await assertNotLastAdministrator(tx, userId)
    }
    await tx.user.update({
      where: { id: userId },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        name: `${input.firstName} ${input.lastName}`,
        role: input.role,
      },
    })
    if (roleChanged) await endSessions(tx, userId)
    await audit(tx, {
      action: 'staff.updated',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: roleChanged ? { from: user.role, to: input.role } : {},
    })
  })
}

/**
 * An Administrator deletes a staff account for good, as an alternative to suspending it. The same `deleteAccount`
 * service as every other deletion does the work, so the last active Administrator cannot be deleted and the row stays
 * as an empty tombstone for the audit log. The email of the account must be typed to confirm, and nobody deletes their
 * own account here (that is "Delete my account" on the profile page, which asks for the password).
 */
export async function deleteStaffMember(actorId: string, userId: string, confirmEmail: string): Promise<void> {
  if (userId === actorId)
    throw new DomainError(
      'own-account',
      'You cannot delete your own account here. Use "Delete my account" on your profile.',
    )
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, status: true, email: true } })
  if (!user || user.status === 'DELETED') throw new DomainError('not-found', 'This account was not found.')
  if (!isStaffRole(user.role)) throw new DomainError('bad-state', 'This user is not staff.')
  if (user.email.toLowerCase() !== confirmEmail.trim().toLowerCase())
    throw new DomainError('confirm-email', 'Type the email address of this account to confirm.')
  await deleteAccount(userId)
}

/**
 * Staff delete a player or manager from the user page. Staff accounts are deleted from the Staff accounts page
 * (`deleteStaffMember`), where only Administrators can do it, and nobody deletes their own account here.
 */
export async function deleteUserAsStaff(actorId: string, userId: string): Promise<void> {
  if (userId === actorId)
    throw new DomainError(
      'own-account',
      'You cannot delete your own account here. Use "Delete my account" on your profile.',
    )
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } })
  if (user && isStaffRole(user.role))
    throw new DomainError('staff-account', 'Staff accounts are deleted from the Staff accounts page.')
  await deleteAccount(userId)
}

/** Returns a staff member to their earlier role, or suspends an account that has none (ADM-4.2). */
export async function removeFromStaff(userId: string, confirmEmail: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { role: true, previousRole: true, documentStatus: true, email: true },
    })
    if (user?.role !== 'ADMINISTRATOR' && user?.role !== 'OFFLOAD_ADMIN')
      throw new DomainError('bad-state', 'This user is not staff.')
    if (user.email.toLowerCase() !== confirmEmail.trim().toLowerCase())
      throw new DomainError('confirm-email', 'Type the email address of this account to confirm.')
    await assertNotLastAdministrator(tx, userId)
    if (user.previousRole) {
      await tx.user.update({ where: { id: userId }, data: { role: user.previousRole, previousRole: null } })
      if (user.previousRole === 'PLAYER' && user.documentStatus === 'VERIFIED') await listPlayer(tx, userId)
    } else {
      await tx.user.update({ where: { id: userId }, data: { status: 'SUSPENDED' } })
    }
    await endSessions(tx, userId)
    await audit(tx, {
      action: 'staff.removed',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { returnedTo: user.previousRole ?? 'suspended' },
    })
  })
}
