/** Staff lists show this many rows per page. */
export const STAFF_PAGE_SIZE = 25

/** The page number from the address, at least 1. */
export function pageNumber(value: string | undefined): number {
  const n = Number.parseInt(value ?? '1', 10)
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1
}

export type Paged<T> = { rows: T[]; page: number; hasNext: boolean; total: number }

/** Builds a query string from the given values, leaving out empty ones. */
export function queryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value)
  const text = search.toString()
  return text ? `?${text}` : ''
}
