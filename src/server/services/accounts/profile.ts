import 'server-only'

import type { z } from 'zod'

import { DomainError } from '@/lib/errors'
import type { ownProfileSchema } from '@/lib/validation/staff'
import { db, type Tx } from '@/server/db'

/** A profile picture must be the person's own, finished upload for that purpose. */
export async function assertOwnProfilePicture(tx: Tx, fileId: string | undefined, userId: string): Promise<void> {
  if (!fileId) return
  const file = await tx.file.findUnique({
    where: { id: fileId },
    select: { ownerId: true, purpose: true, status: true },
  })
  if (!file || file.ownerId !== userId || file.purpose !== 'PROFILE_PICTURE' || file.status !== 'READY')
    throw new DomainError('bad-file', 'This file cannot be used. Upload it again.')
}

/** The profile of a staff member: name, phone and picture. Staff have no date of birth or nationality on file. */
export async function updateOwnProfile(userId: string, input: z.output<typeof ownProfileSchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    await assertOwnProfilePicture(tx, input.profilePictureId, userId)
    await tx.user.update({
      where: { id: userId },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        name: `${input.firstName} ${input.lastName}`,
        personalPhone: input.personalPhone ?? null,
        profilePictureId: input.profilePictureId ?? null,
      },
    })
  })
}
