import { Check, ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'
import type { ChecklistItem } from '@/lib/dashboard-start'

/** What is missing before the account is fully set up. Done items stay in the list, marked. */
export function StartChecklist({ items }: { items: ChecklistItem[] }): React.JSX.Element {
  const done = items.filter((i) => i.done).length
  const remaining = items.length - done
  return (
    <section className="bg-surface flex flex-col gap-sm p-md" aria-labelledby="checklist-title">
      <div className="flex flex-col gap-xs">
        <div className="flex items-baseline justify-between gap-sm">
          <h2 id="checklist-title" className="text-h4">
            {remaining === 0 ? 'Everything is set up' : `${remaining} to do`}
          </h2>
          <span className="text-hint">
            {done} of {items.length} done
          </span>
        </div>
        <div className="flex gap-2xs" aria-hidden="true">
          {items.map((item) => (
            <span key={item.id} className={cn('h-xs flex-1', item.done ? 'bg-success' : 'bg-border')} />
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-xs">
        {items.map((item, index) => {
          const open = !item.done && item.href
          const body = (
            <>
              <span
                className={cn(
                  'text-accent-label flex size-avatar-sm shrink-0 items-center justify-center',
                  item.done ? 'bg-success-surface text-success' : 'bg-accent-surface text-accent',
                )}
              >
                {item.done ? <Icon icon={Check} size="md" /> : index + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-h5">{item.label}</span>
                {item.note && !item.done ? <span className="text-hint">{item.note}</span> : null}
              </span>
              {open ? <Icon icon={ChevronRight} size="md" className="text-accent" /> : null}
              <span className="sr-only">{item.done ? 'Done' : 'Not done'}</span>
            </>
          )
          const classes = cn(
            'bg-white border-thin transition-fast flex items-center gap-sm p-sm',
            item.done ? 'border-success' : 'border-border',
            open && 'hover:border-accent',
          )
          return (
            <li key={item.id}>
              {open ? (
                <Link href={item.href!} className={classes}>
                  {body}
                </Link>
              ) : (
                <div className={classes}>{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
