'use client'

import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'

import { cn } from '@/lib/cn'

type Item = { id: string; label: string; content: React.ReactNode }

type Props = {
  label: string
  items: readonly Item[]
  /**
   * `stack`: blocks one above the other beside the panel, the current one orange (the benefits).
   * `pills`: rounded buttons in a row above the panel, the current one orange (the league tables).
   */
  variant?: 'stack' | 'pills'
}

const lists = {
  stack: 'flex flex-col gap-xs md:w-menu-wide md:shrink-0',
  pills: 'flex flex-wrap justify-center gap-xs',
} as const

const tabs = {
  stack:
    'text-button flex cursor-pointer items-center justify-center px-md py-2xl text-center transition-fast bg-surface text-text-light data-selected:bg-accent data-selected:text-surface hover:text-accent data-selected:hover:text-surface',
  pills:
    'text-button cursor-pointer rounded-pill px-md py-xs transition-fast bg-surface text-text-light data-selected:bg-accent data-selected:text-surface hover:text-accent data-selected:hover:text-surface',
} as const

/** Tabs with keyboard support (arrow keys), for the benefits and the league tables on the home page. */
export function ContentTabs({ label, items, variant = 'pills' }: Props): React.JSX.Element {
  return (
    <Tabs className={cn('flex gap-md', variant === 'stack' ? 'flex-col md:flex-row' : 'flex-col')}>
      <TabList aria-label={label} className={lists[variant]}>
        {items.map((item) => (
          <Tab key={item.id} id={item.id} className={tabs[variant]}>
            {item.label}
          </Tab>
        ))}
      </TabList>
      <div className={cn('min-w-0 flex-1', variant === 'stack' && 'flex')}>
        {items.map((item) => (
          <TabPanel key={item.id} id={item.id} className={variant === 'stack' ? 'flex-1' : undefined}>
            {item.content}
          </TabPanel>
        ))}
      </div>
    </Tabs>
  )
}
