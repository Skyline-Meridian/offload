import 'server-only'

import { DomainError } from '@/lib/errors'
import { audit } from '@/server/audit'
import { db } from '@/server/db'
import { enqueue } from '@/server/outbox'
import { notifyRealtime } from '@/server/realtime-notify'
import { assertUserCanLeave } from '@/server/services/accounts/guards'
import { withdrawOpenApplicationsFor } from '@/server/services/applications'
import { deleteOrganisationInTransaction, removeFiles } from '@/server/services/organisations/lifecycle'

/** Private files and the profile picture go with the person. Logos and coach images belong to the organisation. */
const PERSONAL_PURPOSES = ['PROFILE_PICTURE', 'IDENTITY_DOCUMENT', 'CV', 'EXPORT'] as const

/**
 * One service for self-deletion, deletion by staff and the removal of unverified accounts (design 01 section 14.2).
 * The user row stays as a tombstone, so messages, applications and billing records keep a valid reference.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const { fileIds, organisationFileIds } = await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        status: true,
        email: true,
        isNewsletterOptedIn: true,
        playerProfile: { select: { id: true } },
      },
    })
    if (!user || user.status === 'DELETED') throw new DomainError('not-found', 'This account was not found.')
    await assertUserCanLeave(tx, userId)

    await withdrawOpenApplicationsFor(tx, userId)

    // An organisation this manager registered is deleted with them when it was never published and nobody else belongs to it.
    const organisationFileIds: string[] = []
    const memberships = await tx.organisationMember.findMany({
      where: { userId, status: { in: ['PENDING', 'ACTIVE'] } },
      select: {
        id: true,
        source: true,
        organisationId: true,
        organisation: { select: { status: true, deletedAt: true } },
      },
    })
    for (const member of memberships) {
      await tx.organisationMember.update({ where: { id: member.id }, data: { status: 'REMOVED' } })
      if (
        member.source !== 'NEW_ORGANISATION' ||
        member.organisation.status === 'PUBLISHED' ||
        member.organisation.deletedAt
      )
        continue
      const others = await tx.organisationMember.count({
        where: {
          organisationId: member.organisationId,
          status: { in: ['PENDING', 'ACTIVE'] },
          userId: { not: userId },
        },
      })
      if (others > 0) continue
      organisationFileIds.push(...(await deleteOrganisationInTransaction(tx, member.organisationId)))
    }

    const files = await tx.file.findMany({
      where: { ownerId: userId, purpose: { in: [...PERSONAL_PURPOSES] } },
      select: { id: true },
    })
    const fileIds = files.map((f) => f.id)
    await tx.verificationDocument.deleteMany({ where: { fileId: { in: fileIds } } })

    if (user.playerProfile) {
      const profileId = user.playerProfile.id
      await tx.playerCountry.deleteMany({ where: { playerId: profileId } })
      await tx.playerAgeGroup.deleteMany({ where: { playerId: profileId } })
      await tx.playerQualification.deleteMany({ where: { playerId: profileId } })
      await tx.playerSkill.deleteMany({ where: { playerId: profileId } })
      await tx.clubHistory.deleteMany({ where: { playerId: profileId } })
      await tx.achievement.deleteMany({ where: { playerId: profileId } })
      await tx.featuredVideo.deleteMany({ where: { playerId: profileId } })
      if ((await tx.application.count({ where: { playerId: profileId } })) > 0) {
        // Applications keep pointing at the profile row, so it stays as an empty shell.
        await tx.playerProfile.update({
          where: { id: profileId },
          data: {
            primaryPositionId: null,
            secondaryPositionId: null,
            otherPositionId: null,
            heightCm: null,
            weightKg: null,
            currentClubId: null,
            currentClubText: null,
            currentUnionId: null,
            currentUnionText: null,
            currentInstitutionId: null,
            currentInstitutionText: null,
            contractEndDate: null,
            rugbyCode: null,
            highestQualification: null,
            isKeenToRelocate: false,
            isRetired: false,
            isOpenToBrandPartnership: false,
            strengths: null,
            workOns: null,
            colourPersonality: null,
            isCapped: false,
            firstCap: null,
            lastCap: null,
            totalCaps: null,
            maxSpeedMs: null,
            broadJumpCm: null,
            test1200Sec: null,
            cmjCm: null,
            bench1rmKg: null,
            squat1rmKg: null,
            hasAcademicInterest: false,
            isGraduated: false,
            highlightVideoUrl: null,
            cvFileId: null,
            instagramUrl: null,
            youtubeUrl: null,
            linkedinUrl: null,
            facebookUrl: null,
            xUrl: null,
            listedAt: null,
          },
        })
      } else {
        await tx.playerProfile.delete({ where: { id: profileId } })
      }
    }

    await tx.session.deleteMany({ where: { userId } })
    await tx.account.deleteMany({ where: { userId } })
    await tx.token.deleteMany({ where: { userId } })
    await tx.notification.deleteMany({ where: { userId } })
    await tx.cookieConsent.deleteMany({ where: { userId } })

    await tx.user.update({
      where: { id: userId },
      data: {
        status: 'DELETED',
        email: `deleted-${userId}@deleted.invalid`,
        pendingEmail: null,
        name: null,
        image: null,
        firstName: null,
        lastName: null,
        dateOfBirth: null,
        nationalities: [],
        personalPhone: null,
        bio: null,
        profilePictureId: null,
        documentStatus: 'NONE',
        isNewsletterOptedIn: false,
        isEmailVerified: false,
        lastSeenAt: null,
      },
    })
    await notifyRealtime(tx, { type: 'session.revoked', userId })
    if (user.isNewsletterOptedIn) await enqueue(tx, 'newsletter.unsubscribe', { userId, email: user.email })
    await audit(tx, {
      action: 'account.deleted',
      subjectType: 'User',
      subjectId: userId,
      relatedUserIds: [userId],
      data: { role: user.role },
    })
    return { fileIds, organisationFileIds }
  })
  await removeFiles([...fileIds, ...organisationFileIds])
}
