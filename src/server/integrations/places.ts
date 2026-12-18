import 'server-only'

import { env } from '@/server/env'

/**
 * Checks that a Google place id exists. With no key configured it returns true outside production,
 * so forms can be tested locally.
 */
export async function placeExists(placeId: string): Promise<boolean> {
  if (!env.GOOGLE_PLACES_SERVER_KEY) return env.NODE_ENV !== 'production'
  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { 'X-Goog-Api-Key': env.GOOGLE_PLACES_SERVER_KEY, 'X-Goog-FieldMask': 'id' },
    })
    return response.ok
  } catch {
    return false
  }
}

export type Coordinates = { latitude: number; longitude: number }

/** Where a Google place is, for the map tab of the listings. Null when there is no key or no answer. */
export async function placeCoordinates(placeId: string): Promise<Coordinates | null> {
  if (!env.GOOGLE_PLACES_SERVER_KEY) return null
  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { 'X-Goog-Api-Key': env.GOOGLE_PLACES_SERVER_KEY, 'X-Goog-FieldMask': 'location' },
    })
    if (!response.ok) return null
    const body = (await response.json()) as { location?: { latitude?: number; longitude?: number } }
    const { latitude, longitude } = body.location ?? {}
    return typeof latitude === 'number' && typeof longitude === 'number' ? { latitude, longitude } : null
  } catch {
    return null
  }
}

export type GeocodeHit = {
  placeId: string
  location: Coordinates
  /** How exact the match is: ROOFTOP, RANGE_INTERPOLATED, GEOMETRIC_CENTER or APPROXIMATE. */
  granularity: string
  /** What Google thinks the match is: street_address, route, locality, postal_code, establishment and so on. */
  types: string[]
  formattedAddress: string
}

/**
 * Looks an address up with the Geocoding API (v4). Returns the matches best first, an empty list when Google knows
 * nothing like it, and null when there is no key or Google could not be reached.
 */
export async function geocodeAddress(addressQuery: string, regionCode?: string): Promise<GeocodeHit[] | null> {
  if (!env.GOOGLE_PLACES_SERVER_KEY) return null
  const params = new URLSearchParams({ addressQuery, languageCode: 'en' })
  if (regionCode) params.set('regionCode', regionCode)
  try {
    const response = await fetch(`https://geocode.googleapis.com/v4/geocode/address?${params.toString()}`, {
      headers: { 'X-Goog-Api-Key': env.GOOGLE_PLACES_SERVER_KEY },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return null
    const body = (await response.json()) as {
      results?: {
        placeId?: string
        location?: { latitude?: number; longitude?: number }
        granularity?: string
        types?: string[]
        formattedAddress?: string
      }[]
    }
    const hits: GeocodeHit[] = []
    for (const r of body.results ?? []) {
      const { latitude, longitude } = r.location ?? {}
      if (!r.placeId || typeof latitude !== 'number' || typeof longitude !== 'number') continue
      hits.push({
        placeId: r.placeId,
        location: { latitude, longitude },
        granularity: r.granularity ?? 'APPROXIMATE',
        types: r.types ?? [],
        formattedAddress: r.formattedAddress ?? '',
      })
    }
    return hits
  } catch {
    return null
  }
}
