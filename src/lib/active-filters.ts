export type FilterChip = { label: string; href: string }

/**
 * One chip for each filter in use, each linking to the same listing without that filter.
 * `describe` returns the chip text, or null for values that are not shown as a chip (such as a chosen tab).
 */
export function activeFilterChips(
  base: string,
  params: URLSearchParams,
  describe: (name: string, value: string) => string | null,
): FilterChip[] {
  const chips: FilterChip[] = []
  for (const [name, value] of params) {
    const label = describe(name, value)
    if (!label) continue
    const rest = new URLSearchParams()
    let removed = false
    for (const [n, v] of params) {
      if (!removed && n === name && v === value) {
        removed = true
        continue
      }
      rest.append(n, v)
    }
    chips.push({ label, href: rest.size > 0 ? `${base}?${rest.toString()}` : base })
  }
  return chips
}

/** The text of a chip from a field name, the labels of its values and a title: "Position: Hooker". */
export function chipLabel(title: string, value: string, labels?: ReadonlyMap<string, string>): string {
  return `${title}: ${labels?.get(value) ?? value}`
}

/**
 * The address parameters of a request, one entry for each repeated value; empty ones and the paging cursor left out.
 * Names in `listKeys` may also hold a comma separated list, which is split into one entry for each value.
 */
export function requestParams(
  searchParams: Record<string, string | string[] | undefined>,
  listKeys: readonly string[] = [],
): URLSearchParams {
  const out = new URLSearchParams()
  for (const [name, value] of Object.entries(searchParams)) {
    if (name === 'cursor' || value === undefined) continue
    const values = (Array.isArray(value) ? value : [value]).flatMap((v) =>
      listKeys.includes(name) ? v.split(',') : [v],
    )
    for (const v of values) if (v.trim() !== '') out.append(name, v.trim())
  }
  return out
}
