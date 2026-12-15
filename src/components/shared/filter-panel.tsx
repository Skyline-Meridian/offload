'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

/** The filter column of a listing. Always open beside the results on large screens; opens with a button above them on small ones. */
export function FilterPanel({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <aside
      aria-label="Filters"
      className="flex flex-col gap-sm lg:border-text-light lg:w-menu-wide lg:shrink-0 lg:border-r lg:pr-md"
    >
      <Button
        variant="ghost"
        size="sm"
        className="self-start lg:hidden"
        aria-expanded={open}
        aria-controls="listing-filters"
        onPress={() => setOpen((v) => !v)}
      >
        <Icon icon={SlidersHorizontal} size="sm" />
        {open ? 'Hide filters' : 'Show filters'}
      </Button>
      <div id="listing-filters" className={cn(open ? 'block' : 'max-lg:hidden')}>
        {children}
      </div>
    </aside>
  )
}
