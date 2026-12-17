/** The answer to "where is this address on the map?" shared by the server lookup and the address form. */
export type LocateResult =
  /** An exact match: a place id and its position. */
  | { status: 'found'; placeId: string; latitude: number; longitude: number; mapAddress: string }
  /** No exact match. The position is the town (or country) to start from, and the user places the pin. */
  | { status: 'nearby'; latitude: number; longitude: number; scope: 'town' | 'country' }
  /** Nothing was found, not even the town. */
  | { status: 'none' }
  /** The lookup could not run: no key, Google did not answer, or too many requests. */
  | { status: 'unavailable'; message: string }

/** Kinds of place that stand for an area, not for one spot. A match of these kinds is not exact. */
const AREA_TYPES = new Set([
  'locality',
  'sublocality',
  'neighborhood',
  'postal_town',
  'postal_code',
  'postal_code_prefix',
  'administrative_area_level_1',
  'administrative_area_level_2',
  'administrative_area_level_3',
  'country',
])

/** True when Google matched one spot (a building, a plot, a street address or a named place) and not an area. */
export function isExactMatch(granularity: string, types: readonly string[]): boolean {
  if (granularity === 'APPROXIMATE') return false
  return !types.some((t) => AREA_TYPES.has(t))
}

/** Valid latitude and longitude, in degrees. */
export function isCoordinate(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  )
}
