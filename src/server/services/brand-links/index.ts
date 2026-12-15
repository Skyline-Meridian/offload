import 'server-only'

import { DomainError } from '@/lib/errors'
import { routes } from '@/lib/routes'
import { audit } from '@/server/audit'
import type { Viewer } from '@/server/dal/viewer'
import { db } from '@/server/db'
import { notify } from '@/server/notify'
import { hasActiveSubscription } from '@/server/services/billing/entitlement'
import { managersToNotify } from '@/server/services/organisations/members'

function fullName(user: { firstName: string | null; lastName: string | null }): string {
  return `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || 'A player'
}

/** A brand adds a player. The link waits (PENDING) until the player accepts it. */
export async function addPlayerToBrand(viewer: Viewer, playerId: string): Promise<void> {
  const brand = viewer.organisation
  if (!brand || brand.type !== 'BRAND') throw new DomainError('not-allowed', 'Only brands can add players.')
  if (!(await hasActiveSubscription(brand.id))) {
    throw new DomainError('subscription', 'You need a subscription to add players to your brand.')
  }
  await db.$transaction(async (tx) => {
    const player = await tx.playerProfile.findFirst({
      where: { id: playerId, listedAt: { not: null }, isHidden: false, user: { status: 'ACTIVE' } },
      select: { id: true, user: { select: { id: true } } },
    })
    if (!player) throw new DomainError('not-found', 'Player not found.')
    const existing = await tx.playerBrand.findUnique({
      where: { playerId_organisationId: { playerId, organisationId: brand.id } },
    })
    if (existing) {
      throw new DomainError(
        'already-linked',
        existing.status === 'ACCEPTED'
          ? 'This player is already with your brand.'
          : 'This player has been asked already.',
      )
    }
    await tx.playerBrand.create({ data: { playerId, organisationId: brand.id } })
    await notify(tx, {
      userIds: [player.user.id],
      type: 'brand-link.requested',
      linkPath: routes.myBrands,
      subjectName: brand.name,
    })
    await audit(tx, {
      action: 'brand-link.requested',
      subjectType: 'PlayerBrand',
      subjectId: `${playerId}:${brand.id}`,
      relatedUserIds: [player.user.id],
      relatedOrgId: brand.id,
    })
  })
}

/** The player accepts or declines a request. Declining removes it. */
export async function answerBrandRequest(viewer: Viewer, organisationId: string, accept: boolean): Promise<void> {
  await db.$transaction(async (tx) => {
    const link = await tx.playerBrand.findFirst({
      where: {
        organisationId,
        status: 'PENDING',
        player: { userId: viewer.user.id },
        organisation: { type: 'BRAND', status: 'PUBLISHED', deletedAt: null },
      },
      select: { playerId: true },
    })
    if (!link) throw new DomainError('not-found', 'This request is no longer there.')
    const key = { playerId_organisationId: { playerId: link.playerId, organisationId } }
    if (accept) {
      await tx.playerBrand.update({ where: key, data: { status: 'ACCEPTED', acceptedAt: new Date() } })
      await notify(tx, {
        userIds: await managersToNotify(tx, organisationId),
        type: 'brand-link.accepted',
        linkPath: routes.brandPlayers,
        subjectName: fullName(viewer.user),
      })
    } else {
      await tx.playerBrand.delete({ where: key })
    }
    await audit(tx, {
      action: accept ? 'brand-link.accepted' : 'brand-link.declined',
      subjectType: 'PlayerBrand',
      subjectId: `${link.playerId}:${organisationId}`,
      relatedUserIds: [viewer.user.id],
      relatedOrgId: organisationId,
    })
  })
}

/**
 * Ends a link. The player ends her own link to any brand; a brand manager ends a link of the own brand.
 * It is the same action for a pending request and an accepted link.
 */
export async function removeBrandLink(
  viewer: Viewer,
  input: { playerId?: string; organisationId?: string },
): Promise<void> {
  const isPlayer = viewer.role === 'PLAYER'
  const organisationId = isPlayer ? input.organisationId : viewer.organisation?.id
  if (!organisationId) throw new DomainError('not-allowed', 'You cannot do this.')
  await db.$transaction(async (tx) => {
    const link = await tx.playerBrand.findFirst({
      where: isPlayer
        ? { organisationId, player: { userId: viewer.user.id } }
        : { organisationId, playerId: input.playerId },
      select: { playerId: true, player: { select: { userId: true } } },
    })
    if (!link) throw new DomainError('not-found', 'This link is no longer there.')
    await tx.playerBrand.delete({ where: { playerId_organisationId: { playerId: link.playerId, organisationId } } })
    await audit(tx, {
      action: 'brand-link.removed',
      subjectType: 'PlayerBrand',
      subjectId: `${link.playerId}:${organisationId}`,
      relatedUserIds: [link.player.userId],
      relatedOrgId: organisationId,
      data: { by: isPlayer ? 'player' : 'brand' },
    })
  })
}
