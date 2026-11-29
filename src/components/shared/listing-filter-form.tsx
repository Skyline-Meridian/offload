'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { Button, LinkButton } from '@/components/ui/button'
import { cn } from '@/lib/cn'

type Props = {
  /** The listing's own address. The form sends the filters there and "Clear filters" goes there. */
  action: string
  /** Values that stay when filtering, such as the chosen tab. */
  keep?: Record<string, string>
  children: React.ReactNode
}

const typed = new Set(['text', 'search', 'number'])

/**
 * The filter form of a listing. It is a plain GET form, so it works without scripts and the filters live in the
 * address. With scripts, choosing an option applies it at once, as on the WordPress site; typed text applies on Enter.
 */
export function ListingFilterForm({ action, keep, children }: Props): React.JSX.Element {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function apply(form: HTMLFormElement): void {
    const query = new URLSearchParams()
    for (const [name, value] of new FormData(form)) {
      if (typeof value === 'string' && value !== '') query.append(name, value)
    }
    const target = query.size > 0 ? `${action}?${query.toString()}` : action
    startTransition(() => router.replace(target, { scroll: false }))
  }

  const clearHref = keep && Object.keys(keep).length > 0 ? `${action}?${new URLSearchParams(keep).toString()}` : action

  return (
    <form
      method="get"
      action={action}
      role="search"
      aria-busy={pending}
      className={cn('flex flex-col gap-md', pending && 'opacity-60')}
      onSubmit={(event) => {
        event.preventDefault()
        apply(event.currentTarget)
      }}
      // Capture phase: React Aria's checkbox stops the change event before it bubbles up to the form.
      onChangeCapture={(event) => {
        const target = event.target
        if (target instanceof HTMLInputElement && typed.has(target.type)) return
        const form = event.currentTarget
        // Read the form after the control has taken its new value
        setTimeout(() => apply(form), 0)
      }}
    >
      {keep
        ? Object.entries(keep).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)
        : null}
      {children}
      <div className="flex flex-wrap gap-xs">
        <Button type="submit" size="sm">
          Apply
        </Button>
        <LinkButton href={clearHref} variant="ghost" size="sm">
          Clear filters
        </LinkButton>
      </div>
    </form>
  )
}
