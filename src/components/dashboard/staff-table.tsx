import { Children } from 'react'

import { EmptyState } from '@/components/ui/empty-state'
import { cn } from '@/lib/cn'

type TableProps = {
  caption: string
  head: readonly string[]
  children: React.ReactNode
  className?: string
  /** What to show instead of the table when there are no rows, for example "No users found". */
  empty?: string
}

/**
 * A plain data table for the staff lists. The server sorts, filters and pages; this only lays out the rows.
 * With `empty`, a table without rows is replaced by that message.
 */
export function StaffTable({ caption, head, children, className, empty }: TableProps): React.JSX.Element {
  if (empty !== undefined && Children.toArray(children).length === 0) return <EmptyState title={empty} />
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-surface">
            {head.map((label, index) => (
              <th key={`${label}-${index}`} scope="col" className="text-label px-sm py-xs">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function Row({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return <tr className={cn('border-thin border-border', className)}>{children}</tr>
}

export function Cell({ children, className }: { children?: React.ReactNode; className?: string }): React.JSX.Element {
  return <td className={cn('text-body px-sm py-xs align-top', className)}>{children}</td>
}
