'use client'

import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ComboBox, Input, Label, ListBox, ListBoxItem, Popover, useFilter } from 'react-aria-components'

import { listOrganisationOptions } from '@/actions/organisation'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/cn'
import type { OrganisationPickerOption } from '@/lib/view-models/organisations'

type Props = {
  /** The field that receives the id of the chosen organisation (empty when the text is not an organisation). */
  idName: string
  /** The field that receives the typed text (empty when an organisation is chosen). */
  textName: string
  label: string
  type: 'CLUB' | 'UNION' | 'INSTITUTION'
  /** What is saved: an organisation on Offload, or a typed name. */
  id?: string
  name?: string
  text?: string
  errors?: readonly string[]
  hint?: string
}

const defaultHint = 'Start typing to choose one that is on Offload, or write the full name.'

/** The most entries shown at once, so a long list stays quick. */
const MAX_SHOWN = 50

/**
 * One field for an organisation. Typing lists the organisations on Offload that match; choosing one links it. Text that
 * is not chosen from the list is kept as it is typed. Only one of the two is sent.
 */
export function OrganisationOrText({
  idName,
  textName,
  label,
  type,
  id = '',
  name = '',
  text = '',
  errors,
  hint = defaultHint,
}: Props): React.JSX.Element {
  const [options, setOptions] = useState<OrganisationPickerOption[]>([])
  const [key, setKey] = useState<string | null>(id || null)
  const [input, setInput] = useState(id ? name : text)
  const { contains } = useFilter({ sensitivity: 'base' })
  const invalid = Boolean(errors?.length)

  useEffect(() => {
    let cancelled = false
    void listOrganisationOptions(type).then((found) => {
      if (!cancelled) setOptions(found)
    })
    return () => {
      cancelled = true
    }
  }, [type])

  // The organisation that was saved stays in the list even when the list does not hold it.
  const all = id && !options.some((o) => o.id === id) ? [{ id, name, city: null }, ...options] : options
  const shown = (input.trim() === '' ? all : all.filter((o) => contains(o.name, input.trim()))).slice(0, MAX_SHOWN)

  const choose = (next: string | null): void => {
    setKey(next)
    const picked = all.find((o) => o.id === next)
    if (picked) setInput(picked.name)
  }

  return (
    <div className="flex flex-col gap-2xs">
      <input type="hidden" name={idName} value={key ?? ''} />
      <input type="hidden" name={textName} value={key ? '' : input.trim()} />
      <ComboBox
        aria-label={label}
        allowsCustomValue
        items={shown}
        inputValue={input}
        selectedKey={key}
        onInputChange={(value) => {
          setInput(value)
          // Editing the text of a chosen organisation turns it back into plain text.
          setKey((current) => (current && all.find((o) => o.id === current)?.name === value ? current : null))
        }}
        onSelectionChange={(next) => choose(next === null ? null : String(next))}
        onBlur={() => {
          // Text that is exactly the name of an organisation on Offload is that organisation.
          if (key) return
          const same = all.filter((o) => o.name.trim().toLowerCase() === input.trim().toLowerCase())
          if (same.length === 1 && same[0]) choose(same[0].id)
        }}
        className="flex flex-col gap-2xs"
      >
        <Label className="text-label">{label}</Label>
        <div className="relative">
          <Input
            className={cn(
              'text-body bg-surface border-thin border-border rounded-none px-sm py-xs w-full text-text-light h-control pr-2xl focus:border-accent focus:text-heading focus:outline-none',
              invalid && 'border-error',
            )}
          />
          <Button
            aria-label={`Show the organisations on Offload for ${label}`}
            className="text-text-light hover:text-heading absolute top-0 right-xs bottom-0 flex cursor-pointer items-center p-2xs"
          >
            <Icon icon={ChevronDown} size="sm" />
          </Button>
        </div>
        <Popover className="bg-white border-thin border-border shadow-overlay z-overlay popover-as-wide-as-trigger max-w-full">
          <ListBox items={shown} className="max-h-list overflow-y-auto outline-none">
            {(o) => (
              <ListBoxItem
                id={o.id}
                textValue={o.name}
                className="text-body data-focused:bg-surface flex cursor-pointer items-center justify-between gap-xs px-sm py-2xs outline-none"
              >
                <span>{o.name}</span>
                {o.city ? <span className="text-hint">{o.city}</span> : null}
              </ListBoxItem>
            )}
          </ListBox>
        </Popover>
      </ComboBox>
      {hint ? <p className="text-hint">{hint}</p> : null}
      {invalid ? <p className="text-body text-error">{errors!.join(' ')}</p> : null}
    </div>
  )
}
