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
