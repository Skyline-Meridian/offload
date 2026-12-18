import 'server-only'

import { DomainError } from '@/lib/errors'
import { isCoordinate } from '@/lib/locate'
import { placeCoordinates, placeExists, type Coordinates } from '@/server/integrations/places'

/** A Google place id that was just chosen must exist. One that is already saved is not asked about again. */
export async function assertPlace(placeId: unknown, previous: string | null): Promise<void> {
  if (typeof placeId !== 'string' || placeId === '' || placeId === previous) return
  if (!(await placeExists(placeId)))
    throw new DomainError('bad-place', "We couldn't find this place. Pick it again from the list.")
}

/** The names of the form fields that carry one address and its position. */
export type LocationFields = {
  placeId: string
  latitude: string
  longitude: string
  /** The address fields of which at least one means "there is an address". */
  lines: readonly string[]
}

/**
 * The position of one address of a form. The form sends the position it checked on the map (a found address, or a pin
 * the person placed); without one, the position of the place id is used. An address with no position is refused, and
 * no address means no position.
 */
export async function resolveLocation(
  data: Record<string, unknown>,
  fields: LocationFields,
  stored: { placeId: string | null; latitude: number | null; longitude: number | null },
  what: string,
): Promise<Coordinates | null> {
  const hasAddress = fields.lines.some((name) => {
    const v = data[name]
    return typeof v === 'string' && v !== ''
  })
  if (!hasAddress) return null
  await assertPlace(data[fields.placeId], stored.placeId)
  const sent = data[fields.placeId]
  const placeId = typeof sent === 'string' && sent !== '' ? sent : null
  const latitude = data[fields.latitude]
  const longitude = data[fields.longitude]
  const coordinates: Coordinates | null = isCoordinate(latitude, longitude)
    ? { latitude: latitude as number, longitude: longitude as number }
    : placeId
      ? placeId === stored.placeId && stored.latitude !== null && stored.longitude !== null
        ? { latitude: stored.latitude, longitude: stored.longitude }
        : await placeCoordinates(placeId)
      : null
  if (!coordinates)
    throw new DomainError(
      'no-location',
      `The ${what} must be on the map before saving. Wait for it to be found, or place the pin.`,
    )
  return coordinates
}
