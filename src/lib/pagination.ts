/** Staff lists show this many rows per page. */
export const STAFF_PAGE_SIZE = 7

/** One database query fetches this many pages, and the pages inside it are served from that one result. */
export const PAGES_PER_QUERY = 5

/** The rows of one database query. */
export const STAFF_QUERY_SIZE = STAFF_PAGE_SIZE * PAGES_PER_QUERY

/** The page number from the address, at least 1. */
export function pageNumber(value: string | undefined): number {
  const n = Number.parseInt(value ?? '1', 10)
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1
}

export type Paged<T> = { rows: T[]; page: number; hasNext: boolean; total: number }

/** What one database query returns: up to `STAFF_QUERY_SIZE` rows, and how many rows match in all. */
export type QueryWindow<T> = { rows: T[]; total: number }

/** Which query a page belongs to, where that query starts in the whole list, and where the page starts inside it. */
export function windowOf(page: number): { index: number; skip: number; offset: number } {
  const index = Math.floor((page - 1) / PAGES_PER_QUERY)
  return { index, skip: index * STAFF_QUERY_SIZE, offset: ((page - 1) % PAGES_PER_QUERY) * STAFF_PAGE_SIZE }
}

/** The page out of the rows of its query. */
export function pageFrom<T>(window: QueryWindow<T>, page: number): Paged<T> {
  const { offset } = windowOf(page)
  return {
    rows: window.rows.slice(offset, offset + STAFF_PAGE_SIZE),
    page,
    hasNext: page * STAFF_PAGE_SIZE < window.total,
    total: window.total,
  }
}

/** A page of a list that is already in memory (small lists such as plans). */
export function pageOfList<T>(rows: T[], page: number): Paged<T> {
  return pageFrom(
    { rows: rows.slice(Math.floor((page - 1) / PAGES_PER_QUERY) * STAFF_QUERY_SIZE), total: rows.length },
    page,
  )
}

export function totalPages(total: number): number {
  return Math.max(1, Math.ceil(total / STAFF_PAGE_SIZE))
}

/** The first page of the query after the one this page belongs to, or null when there is no more data. */
export function nextQueryFirstPage(page: number, total: number): number | null {
  const first = (windowOf(page).index + 1) * PAGES_PER_QUERY + 1
  return (first - 1) * STAFF_PAGE_SIZE < total ? first : null
}

/** Builds a query string from the given values, leaving out empty ones. */
export function queryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value)
  const text = search.toString()
  return text ? `?${text}` : ''
}
