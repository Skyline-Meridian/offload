'use client'

import { useEffect, useState } from 'react'

import { listOrganisationOptions } from '@/actions/organisation'
import { SearchSelect } from '@/components/ui/search-select'
import type { OrganisationPickerOption } from '@/lib/view-models/organisations'

type Props = {
  /** The field that receives the chosen organisation id. */
  name: string
  label: string
  type: 'CLUB' | 'UNION' | 'INSTITUTION' | 'BRAND'
  /** An organisation to start with, for example one the person was just told about. */
  defaultOption?: OrganisationPickerOption
  errors?: readonly string[]
  hint?: string
  required?: boolean
}

/** A dropdown, with a search box, of the published organisations of one type. The chosen id is sent with the form. */
export function OrganisationSelect({
  name,
  label,
  type,
  defaultOption,
  errors,
  hint,
  required,
}: Props): React.JSX.Element {
  const [loaded, setLoaded] = useState<{ type: string; options: OrganisationPickerOption[] } | null>(null)

  useEffect(() => {
    let cancelled = false
    void listOrganisationOptions(type).then((options) => {
      if (!cancelled) setLoaded({ type, options })
    })
    return () => {
      cancelled = true
    }
  }, [type])

  const listed = loaded?.type === type ? loaded.options : []
  // The organisation the person was pointed to stays in the list even when the list does not hold it.
  const options = defaultOption && !listed.some((o) => o.id === defaultOption.id) ? [defaultOption, ...listed] : listed
  return (
    <SearchSelect
      name={name}
      label={label}
      options={options.map((o) => ({ value: o.id, label: o.city ? `${o.name}, ${o.city}` : o.name }))}
      defaultValue={defaultOption?.id}
      isLoading={loaded?.type !== type}
      placeholder="Choose an organisation…"
      hint={hint}
      errors={errors}
      required={required}
    />
  )
}
