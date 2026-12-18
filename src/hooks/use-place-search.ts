'use client'

import { useCallback, useEffect, useRef } from 'react'

import { loadPlacesLibrary, mapsKey as key } from '@/lib/google-maps'
import { addressFromParts, type AddressLines } from '@/lib/place-address'

export type PickedPlace = AddressLines & {
  placeId: string
  formattedAddress: string
  /** Where the place is. Null when Google does not give it. */
  latitude: number | null
  longitude: number | null
}

/**
 * Mounts Google's place search into a container the first time the field is used.
 * Without a browser key nothing is mounted and the field stays a plain text box.
 */
export function usePlaceSearch(onPick: (place: PickedPlace) => void): {
  mount: (container: HTMLElement | null) => void
  isAvailable: boolean
} {
  const mounted = useRef(false)
  const callback = useRef(onPick)
  useEffect(() => {
    callback.current = onPick
  })

  const mount = useCallback((container: HTMLElement | null) => {
    if (!container || mounted.current || !key) return
    mounted.current = true
    void loadPlacesLibrary().then((library) => {
      const { PlaceAutocompleteElement } = library
      const element = new PlaceAutocompleteElement({})
      element.addEventListener('gmp-select', async (event) => {
        const { placePrediction } = event as unknown as { placePrediction: google.maps.places.PlacePrediction }
        const place = placePrediction.toPlace()
        await place.fetchFields({ fields: ['id', 'formattedAddress', 'addressComponents', 'location'] })
        callback.current({
          ...addressFromParts(place.addressComponents ?? []),
          placeId: place.id,
          formattedAddress: place.formattedAddress ?? '',
          latitude: place.location?.lat() ?? null,
          longitude: place.location?.lng() ?? null,
        })
      })
      container.appendChild(element)
    })
  }, [])

  return { mount, isAvailable: Boolean(key) }
}
