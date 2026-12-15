import { TitleBar } from '@/components/content/section-title'
import { cn } from '@/lib/cn'

type SectionProps = {
  title: string
  children: React.ReactNode
  className?: string
}

/** A white block of a profile page with its title and the orange line under it. Used by players and organisations. */
export function ProfileSection({ title, children, className }: SectionProps): React.JSX.Element {
  return (
    <section className={cn('bg-white border-thin border-border flex flex-col gap-md p-lg', className)}>
      <div className="flex flex-col gap-xs">
        <h2 className="text-h4">{title}</h2>
        <TitleBar narrow />
      </div>
      {children}
    </section>
  )
}

type FactListProps = {
  items: [string, React.ReactNode][]
  /** The text shown when no fact has a value. */
  emptyText?: string
  /** How many columns from tablet width up. */
  columns?: 1 | 2 | 3
}

const columnClasses = { 1: undefined, 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' } as const

/** Label and value pairs. Pairs without a value are left out. */
export function FactList({ items, emptyText = 'Details not provided', columns = 1 }: FactListProps): React.JSX.Element {
  const shown = items.filter(([, v]) => v !== null && v !== undefined && v !== '')
  if (shown.length === 0) return <p className="text-body">{emptyText}</p>
  return (
    <dl className={cn('grid gap-sm', columnClasses[columns])}>
      {shown.map(([label, value]) => (
        <div key={label} className="border-border flex flex-col border-b pb-xs last:border-b-0">
          <dt className="text-hint">{label}</dt>
          <dd className="text-label">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Short values as small grey pills (qualifications, skills, countries, leagues). */
export function ChipList({ items, label }: { items: readonly string[]; label: string }): React.JSX.Element | null {
  if (items.length === 0) return null
  return (
    <div className="flex flex-col gap-2xs">
      <p className="text-hint">{label}</p>
      <ul className="flex flex-wrap gap-xs">
        {items.map((item) => (
          <li key={item} className="bg-surface text-chip px-sm py-2xs rounded-pill">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One figure with its label, for the row of key facts under the name. */
export function StatTile({ value, label }: { value: React.ReactNode; label: string }): React.JSX.Element {
  return (
    <div className="bg-white border-thin border-border flex flex-col px-sm py-xs">
      <p className="text-h5">{value}</p>
      <p className="text-chip text-text-light">{label}</p>
    </div>
  )
}
