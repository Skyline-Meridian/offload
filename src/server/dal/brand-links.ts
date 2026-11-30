import 'server-only'

import type { BrandLinkRow, PlayerBrandLinkRow } from '@/lib/view-models/brand-links'
import { db } from '@/server/db'

/** The players of a brand, accepted and waiting, for the brand's manager page. */
export async function listBrandPlayers(organisationId: string): Promise<BrandLinkRow[]> {
  const rows = await db.playerBrand.findMany({
    where: { organisationId, player: { user: { status: 'ACTIVE' } } },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    select: {
      status: true,
      playerId: true,
      player: {
        select: {
          primaryPosition: { select: { label: true } },
          user: { select: { firstName: true, lastName: true, profilePictureId: true } },
        },
      },
    },
  })
  return rows.map((r) => ({
    playerId: r.playerId,
    name: `${r.player.user.firstName ?? ''} ${r.player.user.lastName ?? ''}`.trim(),
    pictureFileId: r.player.user.profilePictureId,
    primaryPosition: r.player.primaryPosition?.label ?? null,
    isAccepted: r.status === 'ACCEPTED',
  }))
}

/** The brands of a player: requests waiting for her answer and the accepted brands. Hidden when the brand is not published. */
export async function listPlayerBrands(userId: string): Promise<PlayerBrandLinkRow[]> {
  const rows = await db.playerBrand.findMany({
    where: { player: { userId }, organisation: { type: 'BRAND', status: 'PUBLISHED', deletedAt: null } },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    select: {
      status: true,
      organisation: { select: { id: true, name: true, slug: true, type: true, logoFileId: true } },
    },
  })
  return rows.map((r) => ({
    organisationId: r.organisation.id,
    name: r.organisation.name,
    slug: r.organisation.slug,
    type: r.organisation.type,
    logoFileId: r.organisation.logoFileId,
    isAccepted: r.status === 'ACCEPTED',
  }))
}

/** Whether a brand has already added a player: no link, a waiting request or an accepted link. */
export async function getBrandLinkState(
  organisationId: string,
  playerId: string,
): Promise<'none' | 'pending' | 'accepted'> {
  const link = await db.playerBrand.findUnique({
    where: { playerId_organisationId: { playerId, organisationId } },
    select: { status: true },
  })
  if (!link) return 'none'
  return link.status === 'ACCEPTED' ? 'accepted' : 'pending'
}
