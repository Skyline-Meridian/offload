import Link from 'next/link'

import { queryString } from '@/lib/pagination'

type Props = {
  basePath: string
  /** The other values in the address (filters, tab), kept when moving between pages. */
  params: Record<string, string | undefined>
  page: number
  hasNext: boolean
  total: number
}

/** Previous and Next links with the total, for the staff lists. */
export function Pager({ basePath, params, page, hasNext, total }: Props): React.JSX.Element {
  const href = (target: number): string =>
    `${basePath}${queryString({ ...params, page: target > 1 ? String(target) : undefined })}`
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-sm">
      <p className="text-hint">
        {total} {total === 1 ? 'result' : 'results'}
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
    </nav>
  )
}
