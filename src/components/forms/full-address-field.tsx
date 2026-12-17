'use client'

import { useRef, useState } from 'react'

import { locateAddressAction } from '@/actions/locate'
import { PlaceSearch } from '@/components/forms/address-field'
import { PinMap, type MapView } from '@/components/forms/pin-map'
import { Alert, type AlertVariant } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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

/** Where the address stands on the map, and so what the form tells the person. */
type Check =
  | 'empty'
  | 'saved'
  | 'unchecked'
  | 'checking'
  | 'found'
  | 'nearby-town'
  | 'nearby-country'
  | 'pinned'
  | 'none'
  | 'error'

const ZOOM = { exact: 17, saved: 16, town: 13, country: 5 } as const

const messages: Partial<Record<Check, { variant: AlertVariant; text: string }>> = {
  unchecked: { variant: 'warning', text: 'Check this address on the map before you save.' },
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
    text: 'We could not find this address. Check the details and the country, then try again.',
  },
}

type Props = {
  value: FullAddressValue
  countries: SelectOption[]
  label?: string
  errors?: (name: string) => string[] | undefined
}

const hasLines = (v: FullAddressValue): boolean => Boolean(v.addressLine1 || v.city || v.postcode)

/** The one-line address kept with an address that has no place id. */
function fallbackMapAddress(v: FullAddressValue): string {
  return [v.addressLine1, v.city, v.postcode].filter(Boolean).join(', ')
}

/**
 * The organisation address. Search for an address to fill the lines, edit them to match the documents, then check
 * them on the map. A found address gets its place id and position. When Google cannot find it exactly, the map opens
 * on the town and the person places the pin. The address stays as typed; the map only has to agree with it.
 */
export function FullAddressField({ value, countries, errors, label = 'Address' }: Props): React.JSX.Element {
  const [v, setV] = useState(value)
  const located = v.latitude !== null && v.longitude !== null
  const [check, setCheck] = useState<Check>(located ? 'saved' : hasLines(value) ? 'unchecked' : 'empty')
  const [problem, setProblem] = useState('')
  const nonce = useRef(0)
  const [view, setView] = useState<MapView | null>(
    value.latitude !== null && value.longitude !== null
      ? { latitude: value.latitude, longitude: value.longitude, zoom: ZOOM.saved, key: 0 }
      : null,
  )
  const set = (patch: Partial<FullAddressValue>): void => setV((current) => ({ ...current, ...patch }))
  const moveTo = (latitude: number, longitude: number, zoom: number): void => {
    nonce.current += 1
    setView({ latitude, longitude, zoom, key: nonce.current })
  }

  const { mount, isAvailable } = usePlaceSearch((place) => {
    const { latitude, longitude } = place
    set({
      addressLine1: place.line1,
      addressLine2: '',
      city: place.city,
      region: place.region,
      postcode: place.postcode,
      country: place.country || v.country,
      mapAddress: place.formattedAddress,
      placeId: place.placeId,
      latitude: place.latitude,
      longitude: place.longitude,
    })
    if (latitude !== null && longitude !== null) {
      moveTo(latitude, longitude, ZOOM.exact)
      setCheck('found')
    } else {
      setView(null)
      setCheck('unchecked')
    }
  })

  /** A change to the address means the position no longer belongs to it. */
  const edited = (patch: Partial<FullAddressValue>): void => {
    set({ ...patch, placeId: '', latitude: null, longitude: null, mapAddress: '' })
    setView(null)
    setCheck('unchecked')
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
      set({ placeId: '', latitude: null, longitude: null, mapAddress: '' })
      moveTo(result.latitude, result.longitude, result.scope === 'town' ? ZOOM.town : ZOOM.country)
      setCheck(result.scope === 'town' ? 'nearby-town' : 'nearby-country')
    } else if (result.status === 'none') {
      setView(null)
      setCheck('none')
    } else {
      setView(null)
      setProblem(result.message)
      setCheck('error')
    }
  }

  const locate = async (): Promise<void> => {
    setCheck('checking')
    try {
      apply(
        await locateAddressAction({
          addressLine1: v.addressLine1,
          addressLine2: v.addressLine2,
          city: v.city,
          region: v.region,
          postcode: v.postcode,
          country: v.country,
        }),
      )
    } catch {
      // The request itself failed (offline, server restarted); the person can try again.
      setProblem('The map lookup is not available right now. Try again in a moment.')
      setView(null)
      setCheck('error')
    }
  }

  const pinned = (latitude: number, longitude: number): void => {
    set({ placeId: '', latitude, longitude, mapAddress: '' })
    setCheck('pinned')
  }

  const canLocate = Boolean(v.country) && Boolean(v.addressLine1 || v.city) && check !== 'checking'
  const note = messages[check]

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
          name="addressLine1"
          label="Address line 1"
          value={v.addressLine1}
          onChange={(x) => edited({ addressLine1: x })}
          errors={errors?.('addressLine1')}
        />
        <TextField
          name="addressLine2"
          label="Address line 2"
          value={v.addressLine2}
          onChange={(x) => edited({ addressLine2: x })}
          errors={errors?.('addressLine2')}
        />
        <TextField
          name="city"
          label="Town or city"
          value={v.city}
          onChange={(x) => edited({ city: x })}
          errors={errors?.('city')}
        />
        <TextField
          name="region"
          label="County or region"
          value={v.region}
          onChange={(x) => edited({ region: x })}
          errors={errors?.('region')}
        />
        <TextField
          name="postcode"
          label="Postcode"
          value={v.postcode}
          onChange={(x) => edited({ postcode: x })}
          errors={errors?.('postcode')}
        />
        <Select
          key={v.placeId || 'manual'}
          name="country"
          label="Country"
          options={countries}
          required
          defaultValue={v.country}
          onValueChange={(x) => edited({ country: x })}
          errors={errors?.('country')}
        />
      </div>
      <div className="flex flex-col items-start gap-sm">
        <Button variant="ghost" size="sm" isDisabled={!canLocate} onPress={() => void locate()}>
          {check === 'checking' ? 'Looking…' : 'Show on map'}
        </Button>
        {note ? (
          <Alert variant={note.variant} className="self-stretch">
            {note.text}
          </Alert>
        ) : null}
        {check === 'error' ? (
          <Alert variant="error" className="self-stretch">
            {problem}
          </Alert>
        ) : null}
      </div>
      {view ? (
        <PinMap
          view={view}
          pin={{ latitude: v.latitude ?? view.latitude, longitude: v.longitude ?? view.longitude }}
          onMove={pinned}
        />
      ) : null}
      <input type="hidden" name="mapAddress" value={v.placeId ? v.mapAddress : fallbackMapAddress(v)} />
      <input type="hidden" name="placeId" value={v.placeId} />
      <input type="hidden" name="latitude" value={v.latitude ?? ''} />
      <input type="hidden" name="longitude" value={v.longitude ?? ''} />
    </fieldset>
  )
}
