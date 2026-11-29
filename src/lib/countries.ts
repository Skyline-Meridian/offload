const names = new Intl.DisplayNames(['en-GB'], { type: 'region', fallback: 'code' })

/** Two-letter codes that people write but ISO 3166 does not use. */
const aliases: Record<string, string> = { UK: 'GB' }

/**
 * The English name of a country from its two-letter code, in normal case ("GB" is "United Kingdom").
 * An unknown code is returned as it is, and an empty value gives an empty text.
 */
export function countryName(code: string | null | undefined): string {
  if (!code) return ''
  const upper = code.trim().toUpperCase()
  return names.of(aliases[upper] ?? upper) ?? code
}

/** The names of several country codes, in the same order. */
export function countryNames(codes: readonly string[]): string[] {
  return codes.map(countryName)
}
