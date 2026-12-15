import 'server-only'

import type { Viewer } from '@/server/dal/viewer'
import { canManageOffers } from '@/server/policies/offers'

/** A manager of a published brand organisation. Whether it is subscribed is a separate question. */
export function isBrandManager(
  viewer: Viewer | null,
): viewer is Viewer & { organisation: NonNullable<Viewer['organisation']> } {
  return canManageOffers(viewer) && viewer.organisation.type === 'BRAND'
}

/** Adding a player to a brand needs a manager of a published brand with an active subscription. */
export function canManageBrandPlayers(viewer: Viewer | null): boolean {
  return isBrandManager(viewer) && viewer.entitlements.subscription
}

/** A player answers brand requests and ends her own links. */
export function canRespondToBrands(viewer: Viewer | null): boolean {
  return viewer !== null && viewer.role === 'PLAYER'
}
