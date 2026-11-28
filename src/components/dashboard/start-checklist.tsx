import Link from 'next/link'
import { Check, Circle } from 'lucide-react'

import { Icon } from '@/components/ui/icon'
import { Card } from '@/components/ui/card'
import type { ChecklistItem } from '@/lib/dashboard-start'

/** What is missing before the account is fully set up. Done items stay in the list, marked. */
export function StartChecklist({ items }: { items: ChecklistItem[] }): React.JSX.Element {
  const remaining = items.filter((i) => !i.done).length
  return (
    <Card as="section" className="gap-sm">
      <h2 className="text-h4">{remaining === 0 ? 'Everything is set up' : `${remaining} to do`}</h2>
      <ul className="flex flex-col gap-xs">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-xs">
            <Icon icon={item.done ? Check : Circle} size="sm" />
            <div className="flex flex-col">
              {item.href && !item.done ? (
                <Link href={item.href} className="text-link">
                  {item.label}
                </Link>
              ) : (
                <span className="text-label">{item.label}</span>
              )}
              {item.note && !item.done ? <span className="text-hint">{item.note}</span> : null}
            </div>
            <span className="sr-only">{item.done ? 'Done' : 'Not done'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
