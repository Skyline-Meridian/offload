import 'server-only'

import { DomainError } from '@/lib/errors'
import { routes } from '@/lib/routes'
import { reasonSchema } from '@/lib/validation/staff'
import { audit } from '@/server/audit'
import { bustOrganisation } from '@/server/cache'
import { db } from '@/server/db'
import { notify } from '@/server/notify'
import { notifyRealtime } from '@/server/realtime-notify'
import { assertNotLastVerifiedManager } from '@/server/services/organisations/members'

/** Staff remove one manager of an organisation and revoke their verification. There is no "add manager" action (ADM-8.3). */
export async function removeManager(organisationId: string, userId: string, reason: string): Promise<void> {
  const text = reasonSchema.parse(reason)
  await db.$transaction(async (tx) => {
    const member = await tx.organisationMember.findFirst({
      where: { organisationId, userId, status: { in: ['PENDING', 'ACTIVE'] } },
      select: { id: true, status: true, user: { select: { documentStatus: true } } },
    })
    if (!member) throw new DomainError('not-found', 'This manager is not part of the organisation.')
    const verified = member.status === 'ACTIVE' && member.user.documentStatus === 'VERIFIED'
    if (verified) await assertNotLastVerifiedManager(tx, organisationId, userId)
    await tx.organisationMember.update({
      where: { id: member.id },
      data: { status: 'REMOVED', decidedAt: new Date(), reason: text },
    })
    if (verified)
      await tx.user.update({
        where: { id: userId },
        data: { documentStatus: 'REVOKED', documentDecidedAt: new Date() },
      })
    await notifyRealtime(tx, { type: 'membership.changed', userId })
    await notify(tx, {
      userIds: [userId],
      type: 'verification.rejected',
      linkPath: routes.verification,
      subjectName: 'Your organisation access',
    })
    await audit(tx, {
      action: 'organisation.manager-removed',
      subjectType: 'Organisation',
      subjectId: organisationId,
      relatedUserIds: [userId],
      relatedOrgId: organisationId,
      data: { reason: text },
    })
  })
  bustOrganisation(organisationId)
}
