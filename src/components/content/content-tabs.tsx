'use client'

import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'

type Item = { id: string; label: string; content: React.ReactNode }

type Props = {
  label: string
  items: readonly Item[]
}

/**
 * Rounded tab buttons above a panel, the current one orange (the league tables). Arrow keys move between tabs.
 * The tabs sit two by two on a small screen and in a row from `md`. All panels share one grid cell, so the
 * panel is as tall as the longest one and the page does not jump when the tab changes.
 */
export function ContentTabs({ label, items }: Props): React.JSX.Element {
  return (
    <Tabs className="flex flex-col gap-lg">
      <TabList aria-label={label} className="grid grid-cols-2 gap-xs md:flex md:flex-wrap md:justify-center">
        {items.map((item) => (
          <Tab
            key={item.id}
            id={item.id}
            className="text-button rounded-pill px-md py-xs transition-fast bg-surface text-text-light data-selected:bg-accent data-selected:text-surface hover:text-accent data-selected:hover:text-surface cursor-pointer text-center"
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      <div className="grid min-w-0">
        {items.map((item) => (
          <TabPanel
            key={item.id}
            id={item.id}
            shouldForceMount
            className="data-inert:invisible col-start-1 row-start-1"
          >
            {item.content}
          </TabPanel>
        ))}
      </div>
    </Tabs>
  )
}
