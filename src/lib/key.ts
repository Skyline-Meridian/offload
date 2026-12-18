/**
 * The key of a new entry, made from its name: accents removed, lower case, every run of spaces and punctuation
 * turned into one underscore, and no underscore at either end. For example "Women's Premier" is "womens_premier".
 */
export function keyFromText(text: string, maxLength = 50): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLength)
    .replace(/_+$/g, '')
}

/** The key, or the key with `_2`, `_3` and so on added until it is not in `taken`. */
export function uniqueKey(text: string, taken: ReadonlySet<string>, fallback: string, maxLength = 50): string {
  const base = keyFromText(text, maxLength - 3) || fallback
  let key = base
  for (let n = 2; taken.has(key); n += 1) key = `${base}_${n}`
  return key
}
