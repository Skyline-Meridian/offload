'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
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

export type SearchSelectOption = { value: string; label: string }

type Props = {
  /** The name sent with the form. The chosen value is sent as it is. Leave it out to send nothing and use `onValueChange`. */
  name?: string
  label: string
  options: readonly SearchSelectOption[]
  defaultValue?: string
  /** Shown when nothing is chosen. */
  placeholder?: string
  /** Shown instead of the list while the options are loading. */
  isLoading?: boolean
  hint?: string
  errors?: readonly string[]
  required?: boolean
  className?: string
  onValueChange?: (value: string) => void
}

/** A labelled dropdown with a search box, for lists that are too long to scan. Sends the chosen value. */
export function SearchSelect({
  name,
  label,
  options,
  defaultValue = '',
  placeholder = 'Choose…',
  isLoading = false,
  hint,
  errors,
  required,
  className,
  onValueChange,
}: Props): React.JSX.Element {
  const id = useId()
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const { contains } = useFilter({ sensitivity: 'base' })
  const invalid = Boolean(errors?.length)
  const chosen = options.find((o) => o.value === value)

  return (
    <div className={cn('flex flex-col gap-2xs', className)}>
      <span className="text-label" id={`${id}-label`}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </span>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <AriaButton
          aria-labelledby={`${id}-label`}
          isDisabled={isLoading}
          className={cn(
            'text-body bg-surface border-thin border-border h-control text-heading focus-visible:border-accent flex w-full cursor-pointer items-center justify-between gap-xs rounded-none px-sm py-xs text-left focus:outline-none data-disabled:cursor-wait',
            invalid && 'border-error',
          )}
        >
          <span className={cn('truncate', !chosen && 'text-text-light')}>
            {isLoading ? 'Loading…' : (chosen?.label ?? placeholder)}
          </span>
          <Icon icon={ChevronDown} size="sm" />
        </AriaButton>
        <Popover
          placement="bottom start"
          className="bg-white border-thin border-border shadow-overlay z-overlay popover-as-wide-as-trigger max-w-full"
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
                  selectionMode="single"
                  selectedKeys={value ? [value] : []}
                  onSelectionChange={(keys) => {
                    const next = keys === 'all' ? '' : ([...keys].map(String)[0] ?? '')
                    setValue(next)
                    onValueChange?.(next)
                    setOpen(false)
                  }}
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
              </div>
            </Autocomplete>
          </Dialog>
        </Popover>
      </DialogTrigger>
      {hint ? <p className="text-hint">{hint}</p> : null}
      {invalid ? <p className="text-body text-error">{errors!.join(' ')}</p> : null}
    </div>
  )
}
