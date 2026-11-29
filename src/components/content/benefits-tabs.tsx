'use client'

import { GraduationCap, Landmark, ShieldHalf, UserRound, type LucideIcon } from 'lucide-react'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'

import { CheckList } from '@/components/ui/check-list'
import { Icon } from '@/components/ui/icon'

type Benefit = { id: string; label: string; points: readonly string[] }

type Props = {
  label: string
  items: readonly Benefit[]
}

/** One icon per audience. Icons cannot be passed from a Server Component, so they are chosen here by id. */
const icons: Record<string, LucideIcon> = {
  player: UserRound,
  club: ShieldHalf,
  union: Landmark,
  university: GraduationCap,
}

/** The benefits by audience: a tab block for each audience beside a white panel with a tick list. */
export function BenefitsTabs({ label, items }: Props): React.JSX.Element {
  return (
    <Tabs className="flex flex-col gap-md md:flex-row md:items-stretch">
      <TabList aria-label={label} className="grid grid-cols-2 gap-xs md:w-menu md:shrink-0 md:grid-cols-1">
        {items.map((item) => (
          <Tab
            key={item.id}
            id={item.id}
            className="text-button bg-white text-heading border-thin border-border transition-fast hover:border-accent data-selected:bg-accent data-selected:border-accent data-selected:text-surface group flex cursor-pointer flex-col items-center gap-xs px-sm py-md text-center md:flex-row md:justify-start md:px-md md:text-left"
          >
            <span className="bg-surface text-accent size-badge flex shrink-0 items-center justify-center rounded-full group-data-selected:bg-white">
              <Icon icon={icons[item.id] ?? UserRound} />
            </span>
            {item.label}
          </Tab>
        ))}
      </TabList>
      {/* All panels share one grid cell, so the box is as tall as the longest one and does not jump between tabs. */}
      <div className="grid min-w-0 flex-1">
        {items.map((item) => (
          <TabPanel
            key={item.id}
            id={item.id}
            shouldForceMount
            className="bg-white border-thin border-border data-inert:invisible col-start-1 row-start-1"
          >
            <div className="flex h-full flex-col gap-md p-lg">
              <div className="flex flex-col gap-xs">
                <h3 className="text-h3">{item.label}</h3>
                <span className="bg-accent h-2xs w-2xl" aria-hidden="true" />
              </div>
              <CheckList items={item.points} size="md" />
            </div>
          </TabPanel>
        ))}
      </div>
    </Tabs>
  )
}
