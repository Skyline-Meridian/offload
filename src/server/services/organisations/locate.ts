import 'server-only'

import { countryName } from '@/lib/countries'
import { isExactMatch, type LocateResult } from '@/lib/locate'
import { geocodeAddress, type GeocodeHit } from '@/server/integrations/places'

export type AddressParts = {
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  postcode: string
  /** Two-letter country code. */
  country: string
}

const join = (parts: readonly string[]): string =>
  parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(', ')

function nearby(hit: GeocodeHit, scope: 'town' | 'country'): LocateResult {
  return { status: 'nearby', latitude: hit.location.latitude, longitude: hit.location.longitude, scope }
}

/**
 * Finds an address on the map. An exact match gives a place id and a position. Otherwise the answer is the town (or the
 * country) so the form can open the map there and let the person place the pin.
 */
export async function locateAddress(parts: AddressParts): Promise<LocateResult> {
  const country = countryName(parts.country)
  const unavailable: LocateResult = {
    status: 'unavailable',
    message: 'The map lookup is not available right now. Try again in a moment.',
  }

  const full = await geocodeAddress(
    join([parts.addressLine1, parts.addressLine2, parts.city, parts.region, parts.postcode, country]),
    parts.country,
  )
  if (!full) return unavailable
  const exact = full.find((h) => isExactMatch(h.granularity, h.types))
  if (exact) {
    return {
      status: 'found',
      placeId: exact.placeId,
      latitude: exact.location.latitude,
      longitude: exact.location.longitude,
      mapAddress: exact.formattedAddress,
    }
  }
  if (full[0]) return nearby(full[0], 'town')

  const area = join([parts.city, parts.region, parts.postcode, country])
  if (area !== country) {
    const town = await geocodeAddress(area, parts.country)
    if (town?.[0]) return nearby(town[0], 'town')
  }
  const wide = country ? await geocodeAddress(country, parts.country) : []
  if (wide?.[0]) return nearby(wide[0], 'country')
  return { status: 'none' }
}
