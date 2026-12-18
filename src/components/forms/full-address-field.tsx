'use client'

import { useEffect, useRef, useState } from 'react'

import { locateAddressAction } from '@/actions/locate'
import { PlaceSearch } from '@/components/forms/address-field'
import { PinMap, type MapView } from '@/components/forms/pin-map'
import { Alert, type AlertVariant } from '@/components/ui/alert'
import { TextField } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { usePlaceSearch } from '@/hooks/use-place-search'
import type { LocateResult } from '@/lib/locate'

export type FullAddressValue = {
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  postcode: string
  country: string
  mapAddress: string
  placeId: string
  latitude: number | null
  longitude: number | null
}

/**
 * Where the address stands on the map, and so what the form tells the person.
 * `pending` is an address that has changed and is waiting to be looked up (or to be completed first).
 */
type Check = 'saved' | 'pending' | 'checking' | 'found' | 'nearby-town' | 'nearby-country' | 'pinned' | 'none' | 'error'

const ZOOM = { exact: 17, saved: 16, town: 13, country: 5, world: 2 } as const
const WORLD: MapView = { latitude: 20, longitude: 0, zoom: ZOOM.world, key: 0 }

/** How long after the last keystroke the address is looked up. */
const LOOKUP_DELAY_MS = 900

const messages: Partial<Record<Check, { variant: AlertVariant; text: string }>> = {
  saved: { variant: 'info', text: 'This address is on the map. Drag the pin if it is in the wrong place.' },
  found: { variant: 'success', text: 'Found on the map. Drag the pin if it is in the wrong place.' },
  pinned: { variant: 'success', text: 'The pin is where you placed it.' },
  'nearby-town': {
    variant: 'warning',
    text: 'We could not find this exact address. Drag the pin, or click the map, to put it on the right spot.',
  },
  'nearby-country': {
    variant: 'warning',
    text: 'We could not find this address or the town. Zoom in and click the map to put the pin on the right spot.',
  },
  none: {
    variant: 'error',
    text: 'We could not find this address. Check the details and the country, or click the map to place the pin.',
  },
}

/** The names of the form fields of one address, so one form can hold several addresses. */
export type AddressNames = Record<keyof FullAddressValue, string>

export const CLUB_ADDRESS_NAMES: AddressNames = {
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  region: 'region',
  postcode: 'postcode',
  country: 'country',
  mapAddress: 'mapAddress',
  placeId: 'placeId',
  latitude: 'latitude',
  longitude: 'longitude',
}

/** The fields of an offer's location: `locationLine1`, `locationCity`, the one-line `locationText` and so on. */
export const OFFER_ADDRESS_NAMES: AddressNames = {
  addressLine1: 'locationLine1',
  addressLine2: 'locationLine2',
  city: 'locationCity',
  region: 'locationRegion',
  postcode: 'locationPostcode',
  country: 'locationCountry',
  mapAddress: 'locationText',
  placeId: 'locationPlaceId',
  latitude: 'locationLat',
  longitude: 'locationLng',
}

/** The fields of a training or playing ground: `trainingGroundLine1`, `trainingGroundCity` and so on. */
export function groundAddressNames(ground: 'trainingGround' | 'playingGround'): AddressNames {
  return {
    addressLine1: `${ground}Line1`,
    addressLine2: `${ground}Line2`,
    city: `${ground}City`,
    region: `${ground}Region`,
    postcode: `${ground}Postcode`,
    country: `${ground}Country`,
    // The one-line text that is shown with the map keeps the name the ground always had.
    mapAddress: ground,
    placeId: `${ground}PlaceId`,
    latitude: `${ground}Latitude`,
    longitude: `${ground}Longitude`,
  }
}

type Props = {
  value: FullAddressValue
  countries: SelectOption[]
  label?: string
  /** The form field names. The club address when not given. */
  names?: AddressNames
  errors?: (name: string) => string[] | undefined
}

const canLookUp = (v: Pick<FullAddressValue, 'country' | 'addressLine1' | 'city'>): boolean =>
  Boolean(v.country) && Boolean(v.addressLine1 || v.city)

/** The one-line address kept with an address that has no place id. */
function fallbackMapAddress(v: FullAddressValue): string {
  return [v.addressLine1, v.city, v.postcode].filter(Boolean).join(', ')
}

/**
 * The organisation address, with its map below. Search for an address to fill the lines, edit them to match the
 * documents, and the map follows: a found address gets its place id and position. When Google cannot find it exactly,
 * the map opens on the town and the person places the pin. The address stays as typed; the map only has to agree
 * with it.
 */
export function FullAddressField({
  value,
  countries,
  errors,
  label = 'Address',
  names = CLUB_ADDRESS_NAMES,
}: Props): React.JSX.Element {
  const [v, setV] = useState(value)
  const [check, setCheck] = useState<Check>(value.latitude !== null && value.longitude !== null ? 'saved' : 'pending')
  const [problem, setProblem] = useState('')
  // An address that has no position yet is looked up as soon as the page opens.
  const [lookupDue, setLookupDue] = useState(value.latitude === null || value.longitude === null)
  const [view, setView] = useState<MapView>(
    value.latitude !== null && value.longitude !== null
      ? { latitude: value.latitude, longitude: value.longitude, zoom: ZOOM.saved, key: 0 }
      : WORLD,
  )
  /** Where the pin waits when only the town is known. It is not the address until the person moves it. */
  const [guess, setGuess] = useState<{ latitude: number; longitude: number } | null>(null)
  const nonce = useRef(0)
  /** Answers to older lookups are ignored. */
  const request = useRef(0)

  const set = (patch: Partial<FullAddressValue>): void => setV((current) => ({ ...current, ...patch }))
  const moveTo = (latitude: number, longitude: number, zoom: number): void => {
    nonce.current += 1
    setView({ latitude, longitude, zoom, key: nonce.current })
  }

  const { mount, isAvailable } = usePlaceSearch((place) => {
    request.current += 1
    set({
      addressLine1: place.addressLine1,
      addressLine2: place.addressLine2,
      city: place.city,
      region: place.region,
      postcode: place.postcode,
      country: place.country || v.country,
      mapAddress: place.formattedAddress,
      placeId: place.placeId,
      latitude: place.latitude,
      longitude: place.longitude,
    })
    setGuess(null)
    if (place.latitude !== null && place.longitude !== null) {
      moveTo(place.latitude, place.longitude, ZOOM.exact)
      setLookupDue(false)
      setCheck('found')
    } else {
      setLookupDue(true)
      setCheck('pending')
    }
  })

  /** A change to the address means the position no longer belongs to it, so the address is looked up again. */
  const edited = (patch: Partial<FullAddressValue>): void => {
    request.current += 1
    set({ ...patch, placeId: '', latitude: null, longitude: null, mapAddress: '' })
    setGuess(null)
    setLookupDue(true)
    setCheck('pending')
  }

  const apply = (result: LocateResult): void => {
    if (result.status === 'found') {
      set({
        placeId: result.placeId,
        latitude: result.latitude,
        longitude: result.longitude,
        mapAddress: result.mapAddress,
      })
      moveTo(result.latitude, result.longitude, ZOOM.exact)
      setCheck('found')
    } else if (result.status === 'nearby') {
      setGuess({ latitude: result.latitude, longitude: result.longitude })
      moveTo(result.latitude, result.longitude, result.scope === 'town' ? ZOOM.town : ZOOM.country)
      setCheck(result.scope === 'town' ? 'nearby-town' : 'nearby-country')
    } else if (result.status === 'none') {
      setCheck('none')
    } else {
      setProblem(result.message)
      setCheck('error')
    }
  }

  const { addressLine1, addressLine2, city, region, postcode, country } = v
  useEffect(() => {
    if (!lookupDue || !canLookUp({ addressLine1, city, country })) return
    const timer = setTimeout(() => {
      request.current += 1
      const mine = request.current
      setLookupDue(false)
      setCheck('checking')
      locateAddressAction({ addressLine1, addressLine2, city, region, postcode, country })
        .then((result) => {
          if (mine === request.current) apply(result)
        })
        .catch(() => {
          // The request itself failed (offline, server restarted); typing again looks the address up again.
          if (mine !== request.current) return
          setProblem('The map lookup is not available right now. Change the address to try again.')
          setCheck('error')
        })
    }, LOOKUP_DELAY_MS)
    return () => clearTimeout(timer)
    // `apply` only sets state, so it can stay out of the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupDue, addressLine1, addressLine2, city, region, postcode, country])

  const pinned = (latitude: number, longitude: number): void => {
    request.current += 1
    set({ placeId: '', latitude, longitude, mapAddress: '' })
    setGuess(null)
    setLookupDue(false)
    setCheck('pinned')
  }

  const pin = v.latitude !== null && v.longitude !== null ? { latitude: v.latitude, longitude: v.longitude } : guess
  const note =
    check === 'pending' || check === 'checking'
      ? {
          variant: 'info' as const,
          text: canLookUp(v)
            ? 'Looking for this address on the map…'
            : 'Add the address, the town and the country to find it on the map.',
        }
      : messages[check]

  return (
    <fieldset className="flex flex-col gap-md">
      <legend className="text-h5">{label}</legend>
      <PlaceSearch
        mount={mount}
        isAvailable={isAvailable}
        hint="Pick an address from the list to fill the fields below. Then change them to match your documents."
      />
      <div className="grid gap-md md:grid-cols-2">
        <TextField
          name={names.addressLine1}
          label="Address line 1"
          value={v.addressLine1}
          onChange={(x) => edited({ addressLine1: x })}
          errors={errors?.(names.addressLine1)}
        />
        <TextField
          name={names.addressLine2}
          label="Address line 2"
          value={v.addressLine2}
          onChange={(x) => edited({ addressLine2: x })}
          errors={errors?.(names.addressLine2)}
        />
        <TextField
          name={names.city}
          label="Town or city"
          value={v.city}
          onChange={(x) => edited({ city: x })}
          errors={errors?.(names.city)}
        />
        <TextField
          name={names.region}
          label="County or region"
          value={v.region}
          onChange={(x) => edited({ region: x })}
          errors={errors?.(names.region)}
        />
        <TextField
          name={names.postcode}
          label="Postcode"
          value={v.postcode}
          onChange={(x) => edited({ postcode: x })}
          errors={errors?.(names.postcode)}
        />
        <Select
          key={v.placeId || 'manual'}
          name={names.country}
          label="Country"
          options={countries}
          required
          defaultValue={v.country}
          onValueChange={(x) => edited({ country: x })}
          errors={errors?.(names.country)}
        />
      </div>
      <PinMap view={view} pin={pin} onMove={pinned} label={label} />
      {note ? <Alert variant={note.variant}>{note.text}</Alert> : null}
      {check === 'error' ? <Alert variant="error">{problem}</Alert> : null}
      <input type="hidden" name={names.mapAddress} value={v.placeId ? v.mapAddress : fallbackMapAddress(v)} />
      <input type="hidden" name={names.placeId} value={v.placeId} />
      <input type="hidden" name={names.latitude} value={v.latitude ?? ''} />
      <input type="hidden" name={names.longitude} value={v.longitude ?? ''} />
    </fieldset>
  )
}
