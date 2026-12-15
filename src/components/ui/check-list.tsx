import { Check } from 'lucide-react'

import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

type Props = {
  items: readonly string[]
  /** `sm` for short lines on cards, `md` for sentences. */
  size?: 'sm' | 'md'
  className?: string
}

const textStyles = { sm: 'text-label', md: 'text-body' } as const

/** A list where each line starts with a green tick in a circle. */
export function CheckList({ items, size = 'sm', className }: Props): React.JSX.Element {
  return (
    <ul className={cn('flex flex-col gap-xs', className)}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-xs">
          <span className="bg-success-surface text-success size-icon-lg flex shrink-0 items-center justify-center rounded-full">
            <Icon icon={Check} size="sm" />
          </span>
          <span className={textStyles[size]}>{item}</span>
        </li>
      ))}
    </ul>
  )
}
