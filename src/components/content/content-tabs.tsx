'use client'

import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'

type Item = { id: string; label: string; content: React.ReactNode }

type Props = {
  label: string
  items: readonly Item[]
}

/** Rounded tab buttons in a row above the panel, the current one orange (the league tables). Arrow keys move between tabs. */
export function ContentTabs({ label, items }: Props): React.JSX.Element {
  return (
    <Tabs className="flex flex-col gap-md">
      <TabList aria-label={label} className="flex flex-wrap justify-center gap-xs">
        {items.map((item) => (
          <Tab
            key={item.id}
            id={item.id}
            className="text-button rounded-pill px-md py-xs transition-fast bg-surface text-text-light data-selected:bg-accent data-selected:text-surface hover:text-accent data-selected:hover:text-surface cursor-pointer"
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      <div className="min-w-0 flex-1">
        {items.map((item) => (
          <TabPanel key={item.id} id={item.id}>
            {item.content}
          </TabPanel>
        ))}
      </div>
    </Tabs>
  )
}
