'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import {
  Autocomplete,
  Button as AriaButton,
  Dialog,
  DialogTrigger,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  SearchField,
  useFilter,
} from 'react-aria-components'

import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'

export type MultiSelectOption = { value: string; label: string }

type Props = {
  /** The name sent with the form. The chosen values go as one text, separated by commas. */
  name: string
  label: string
  options: readonly MultiSelectOption[]
  defaultValue?: readonly string[]
  /** Shown when nothing is chosen. */
  placeholder?: string
  className?: string
}

/** A labelled list you can search and tick several items in. Sends the chosen values as one comma separated field. */
export function MultiSelect({
  name,
  label,
  options,
  defaultValue = [],
  placeholder = 'Any',
  className,
}: Props): React.JSX.Element {
  const [selected, setSelected] = useState<Set<string>>(new Set(defaultValue))
  const { contains } = useFilter({ sensitivity: 'base' })
  const shown =
    selected.size === 0
      ? placeholder
      : selected.size === 1
        ? (options.find((o) => o.value === [...selected][0])?.label ?? placeholder)
        : `${selected.size} selected`

  return (
    <div className={cn('flex flex-col gap-2xs', className)}>
      <span className="text-label" id={`${name}-label`}>
        {label}
      </span>
      <input type="hidden" name={name} value={[...selected].join(',')} />
      <DialogTrigger>
        <AriaButton
          aria-labelledby={`${name}-label`}
          className="text-body bg-surface border-thin border-border h-control text-heading focus-visible:border-accent flex w-full cursor-pointer items-center justify-between gap-xs rounded-none px-sm py-xs text-left focus:outline-none"
        >
          <span className={cn('truncate', selected.size === 0 && 'text-text-light')}>{shown}</span>
          <Icon icon={ChevronDown} size="sm" />
        </AriaButton>
        <Popover
          placement="bottom start"
          className="bg-white border-thin border-border shadow-overlay z-overlay w-menu-wide max-w-full"
        >
          <Dialog aria-label={label} className="outline-none">
            <Autocomplete filter={contains}>
              <div className="flex flex-col gap-xs p-xs">
                <SearchField aria-label={`Search ${label}`} autoFocus className="flex flex-col">
                  <Label className="sr-only">{`Search ${label}`}</Label>
                  <Input
                    placeholder="Search…"
                    className="text-body bg-surface border-thin border-border h-control focus:border-accent w-full rounded-none px-sm py-xs focus:outline-none"
                  />
                </SearchField>
                <ListBox
                  aria-label={label}
                  selectionMode="multiple"
                  selectedKeys={selected}
                  onSelectionChange={(keys) =>
                    setSelected(keys === 'all' ? new Set(options.map((o) => o.value)) : new Set([...keys].map(String)))
                  }
                  renderEmptyState={() => <p className="text-hint px-sm py-xs">Nothing found</p>}
                  className="max-h-list overflow-y-auto outline-none"
                >
                  {options.map((o) => (
                    <ListBoxItem
                      key={o.value}
                      id={o.value}
                      textValue={o.label}
                      className="text-body data-focused:bg-surface flex cursor-pointer items-center justify-between gap-xs px-sm py-2xs outline-none"
                    >
                      {({ isSelected }) => (
                        <>
                          <span>{o.label}</span>
                          {isSelected ? <Icon icon={Check} size="sm" className="text-accent" /> : null}
                        </>
                      )}
                    </ListBoxItem>
                  ))}
                </ListBox>
                {selected.size > 0 ? (
                  <button
                    type="button"
                    className="text-link cursor-pointer self-start px-sm"
                    onClick={() => setSelected(new Set())}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </Autocomplete>
          </Dialog>
        </Popover>
      </DialogTrigger>
    </div>
  )
}
