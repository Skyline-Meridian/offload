import Link from 'next/link'

import { Button } from '@/components/ui/button'

type Props = {
  /** Where the form sends the filters and where "Reset" goes. */
  basePath: string
  /** Values that stay when filtering, such as the selected tab. */
  keep?: Record<string, string>
  children: React.ReactNode
}

/** A filter bar for a staff list. It is a plain GET form, so the filtered list has a shareable address. */
export function FilterForm({ basePath, keep, children }: Props): React.JSX.Element {
  return (
    <form method="get" action={basePath} className="flex flex-wrap items-end gap-sm" role="search">
      {keep
        ? Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)
        : null}
      {children}
      <Button type="submit" size="sm" className="h-control">
        Filter
      </Button>
      <Link
        href={keep && Object.keys(keep).length > 0 ? `${basePath}?${new URLSearchParams(keep).toString()}` : basePath}
        className="text-link"
      >
        Reset
      </Link>
    </form>
  )
}
