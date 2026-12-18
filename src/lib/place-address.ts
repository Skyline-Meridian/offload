/** One part of an address as Google returns it. */
export type AddressPart = { types: readonly string[]; longText: string | null; shortText: string | null }

export type AddressLines = {
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  postcode: string
  /** Two-letter country code. */
  country: string
}

/** Countries where the second level of administration is the county people write (the first is England, Wales...). */
const COUNTY_COUNTRIES = new Set(['GB', 'IE'])

/** A house number: digits with an optional letter or range ("12", "12A", "12-14"). "Survey No 130" is not one. */
const HOUSE_NUMBER = /^\d+[a-z]?(?:\s?[-/]\s?\d+[a-z]?)?$/i

/** The pieces of a list that have text, once each, in order. */
function unique(parts: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
    const key = part.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(part)
  }
  return result
}

/**
 * Turns the parts of a Google address into the lines of our address form.
 *
 * - Line 1 is the building when there is one (the person adds their flat or shop number in front), and otherwise
 *   the house number and street.
 * - Line 2 is the street (when line 1 is the building) and the local areas, such as "Shankar Kalat Nagar, Wakad".
 * - A "number" that is not a house number, such as an Indian land survey number, is left out.
 * - The region is the state (Maharashtra, California), or the county in the United Kingdom and Ireland.
 */
export function addressFromParts(parts: readonly AddressPart[]): AddressLines {
  const find = (type: string, short = false): string => {
    const found = parts.find((p) => p.types.includes(type))
    return (short ? found?.shortText : found?.longText) ?? ''
  }
  const country = find('country', true)
  const number = find('street_number')
  const houseNumber = HOUSE_NUMBER.test(number.trim()) ? number.trim() : ''
  const street = [houseNumber, find('route')].filter(Boolean).join(' ')
  const building = unique([find('subpremise'), find('premise')]).join(', ')
  const areas = [find('sublocality_level_2'), find('sublocality_level_1') || find('sublocality')]
  const level1 = find('administrative_area_level_1')
  const level2 = find('administrative_area_level_2')
  const city =
    find('postal_town') || find('locality') || find('sublocality_level_1') || find('administrative_area_level_3')

  const line1 = building || street
  const line2 = unique([building ? street : '', ...areas])
    .filter((p) => p.toLowerCase() !== city.toLowerCase())
    .join(', ')
  return {
    // A place with no building or street (a town, say) puts its local area on line 1 and leaves line 2 empty.
    addressLine1: line1 || line2,
    addressLine2: line1 ? line2 : '',
    city,
    region: COUNTY_COUNTRIES.has(country) ? level2 || level1 : level1 || level2,
    postcode: find('postal_code'),
    country,
  }
}
