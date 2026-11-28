'use client'

import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'

type Item = { id: string; label: string; content: React.ReactNode }

/** Tabs with keyboard support (arrow keys), for the benefits and the league tables on the home page. */
export function ContentTabs({ label, items }: { label: string; items: readonly Item[] }): React.JSX.Element {
  return (
    <Tabs className="flex flex-col gap-md">
      <TabList aria-label={label} className="flex flex-wrap gap-md">
        {items.map((item) => (
          <Tab
            key={item.id}
            id={item.id}
            className="text-button border-border text-heading data-selected:border-accent data-selected:text-accent cursor-pointer border-b-2 px-xs py-2xs transition-fast"
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      {items.map((item) => (
        <TabPanel key={item.id} id={item.id}>
          {item.content}
        </TabPanel>
      ))}
    </Tabs>
  )
}
