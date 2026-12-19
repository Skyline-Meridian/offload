'use client'

import { useState } from 'react'

import { TextField } from '@/components/ui/input'
import { usePlaceSearch } from '@/hooks/use-place-search'

type Common = {
  errors?: (name: string) => string[] | undefined
}

/** Google's search box for an address, with its label and a hint. Nothing shows without a browser key. */
export function PlaceSearch({
  mount,
  isAvailable,
  hint = 'Pick an address from the list to fill the fields below and show it on the map.',
}: {
  mount: (el: HTMLElement | null) => void
  isAvailable: boolean
  hint?: string
}): React.JSX.Element | null {
  if (!isAvailable) return null
  return (
    <div className="flex flex-col gap-2xs">
      <span className="text-label">Search for an address</span>
      <div ref={mount} className="place-search" />
      <p className="text-hint">{hint}</p>
    </div>
  )
}

type SingleProps = Common & {
  name: string
  label: string
  defaultValue?: string
  defaultPlaceId?: string
}

/** One line of text plus an optional Google place id. Typing after a pick clears the place id. */
export function SingleAddressField({
  name,
  label,
  defaultValue = '',
  defaultPlaceId = '',
  errors,
}: SingleProps): React.JSX.Element {
  const [text, setText] = useState(defaultValue)
  const [placeId, setPlaceId] = useState(defaultPlaceId)
  const { mount, isAvailable } = usePlaceSearch((place) => {
    setText(place.formattedAddress)
    setPlaceId(place.placeId)
  })
  return (
    <div className="flex flex-col gap-xs">
      <PlaceSearch mount={mount} isAvailable={isAvailable} />
      <TextField
        name={name}
        label={label}
        value={text}
        onChange={(v) => {
          setText(v)
          setPlaceId('')
        }}
        errors={errors?.(name)}
        hint={isAvailable && !placeId && text ? 'Pick an address from the list to show it on the map' : undefined}
      />
      <input type="hidden" name={`${name}PlaceId`} value={placeId} />
    </div>
  )
}
