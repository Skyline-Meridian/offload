import { Check } from 'lucide-react'

import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

type Props = {
  steps: readonly { id: string; label: string }[]
  /** The position of the current step in `steps`, from 0. */
  current: number
}

/** The progress of a multi-step form: a numbered circle for each step, the finished ones ticked. */
export function Stepper({ steps, current }: Props): React.JSX.Element {
  return (
    <ol className="flex items-start" aria-label="Progress">
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li
            key={step.id}
            className="flex min-w-0 flex-1 flex-col items-center gap-2xs"
            aria-current={active ? 'step' : undefined}
          >
            <div className="flex w-full items-center">
              <span className={cn('step-line', index === 0 && 'invisible', index <= current && 'bg-accent')} />
              <span
                className={cn(
                  'text-label border-thin flex size-badge shrink-0 items-center justify-center rounded-full',
                  done && 'bg-accent border-accent text-white',
                  active && 'border-accent text-accent',
                  !done && !active && 'border-border text-text-light',
                )}
              >
                {done ? <Icon icon={Check} size="sm" /> : index + 1}
              </span>
              <span
                className={cn('step-line', index === steps.length - 1 && 'invisible', index < current && 'bg-accent')}
              />
            </div>
            <span className={cn('text-hint text-center', active && 'text-accent')}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
