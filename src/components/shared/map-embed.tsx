'use client'

import { MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { acceptedCategory } from 'vanilla-cookieconsent'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY

type Props = {
  /** The Google place id of the location. Give this or `query`. */
  placeId?: string
  /** A search text such as "London Eye, London, United Kingdom", for a place without a saved place id. */
  query?: string
  /** A position (a pin placed by hand), for a place without a place id. Give both, or neither. */
  latitude?: number
  longitude?: number
  address: string
  title: string
  /** `tall` is the full-width map of the contact page: no address line above it and a taller frame. */
  size?: 'default' | 'tall'
}

/** Shows the address, and the Google map only after the visitor accepts the "maps" cookie category. */
export function MapEmbed({
  placeId,
  query,
  latitude,
  longitude,
  address,
  title,
  size = 'default',
}: Props): React.JSX.Element | null {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    const check = (): void => setAllowed(acceptedCategory('maps'))
    check()
    window.addEventListener('cc:onConsent', check)
    window.addEventListener('cc:onChange', check)
    return () => {
      window.removeEventListener('cc:onConsent', check)
      window.removeEventListener('cc:onChange', check)
    }
  }, [])
  const [forced, setForced] = useState(false)

  const place = placeId
    ? `place_id:${placeId}`
    : latitude !== undefined && longitude !== undefined
      ? `${latitude},${longitude}`
      : query
  if (!place) return null
  const tall = size === 'tall'

  return (
    <div className="flex flex-col gap-xs">
      {tall ? null : (
        <p className="text-body flex items-start gap-2xs">
          <Icon icon={MapPin} size="sm" className="mt-2xs" />
          {address}
        </p>
      )}
      {key && (allowed || forced) ? (
        <iframe
          title={title}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${encodeURIComponent(place)}&zoom=14`}
          className={tall ? 'h-map w-full border-0' : 'aspect-video w-full border-0'}
        />
      ) : key ? (
        <div
          className={tall ? 'bg-surface h-map flex flex-col items-center justify-center gap-sm text-center' : undefined}
        >
          {tall ? <p className="text-hint">The map is loaded from Google, after you allow it.</p> : null}
          <Button variant="ghost" size="sm" className={tall ? undefined : 'self-start'} onPress={() => setForced(true)}>
            Show map
          </Button>
        </div>
      ) : null}
    </div>
  )
}
