import Link from 'next/link'

import { PrefetchPage } from '@/components/dashboard/prefetch-page'
import { nextQueryFirstPage, PAGES_PER_QUERY, queryString, totalPages } from '@/lib/pagination'

/** The page, inside its query of five pages, on which the next query is asked for in advance. */
const PREFETCH_ON_PAGE_OF_QUERY = 4

type Props = {
  basePath: string
  /** The other values in the address (filters, tab), kept when moving between pages. */
  params: Record<string, string | undefined>
  page: number
  hasNext: boolean
  total: number
}

/** Previous and Next links with the page and the total, for the staff lists. */
export function Pager({ basePath, params, page, hasNext, total }: Props): React.JSX.Element {
  const href = (target: number): string =>
    `${basePath}${queryString({ ...params, page: target > 1 ? String(target) : undefined })}`
  // On the fourth page of a query the next query is fetched, so the sixth page opens without waiting.
  const prefetchPage =
    ((page - 1) % PAGES_PER_QUERY) + 1 === PREFETCH_ON_PAGE_OF_QUERY ? nextQueryFirstPage(page, total) : null
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-sm">
      <p className="text-hint">
        Page {page} of {totalPages(total)}, {total} {total === 1 ? 'result' : 'results'}
      </p>
      <div className="flex gap-md">
        {page > 1 ? (
          <Link href={href(page - 1)} className="text-link" rel="prev">
            Previous
          </Link>
        ) : null}
        {hasNext ? (
          <Link href={href(page + 1)} className="text-link" rel="next">
            Next
          </Link>
        ) : null}
      </div>
      {prefetchPage ? <PrefetchPage href={href(prefetchPage)} /> : null}
    </nav>
  )
}
