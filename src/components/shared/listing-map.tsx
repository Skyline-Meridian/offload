'use client'

import { MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { acceptedCategory } from 'vanilla-cookieconsent'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { loadMapLibraries, mapsKey } from '@/lib/google-maps'
import type { MapMarker } from '@/lib/view-models/map'

type Props = {
  markers: MapMarker[]
  /** Listed results that have no position, so they are not on the map. */
  withoutLocation: number
  /** Name of the things on the map, for the label: "clubs". */
  noun: string
}

/** A pin's pop-up, built from text nodes so a name can never become markup. */
function popup(marker: MapMarker): HTMLElement {
  const box = document.createElement('div')
  const strong = document.createElement('strong')
  const link = document.createElement('a')
  link.href = marker.href
  link.textContent = marker.title
  strong.appendChild(link)
  box.appendChild(strong)
  if (marker.subtitle) {
    const sub = document.createElement('div')
    sub.textContent = marker.subtitle
    box.appendChild(sub)
  }
  return box
}

/**
 * The map tab of a listing: one pin for each result with a position. The Google map loads only after the visitor
 * accepts the "maps" cookie category (or asks for the map), as on every other page with a map.
 */
export function ListingMap({ markers, withoutLocation, noun }: Props): React.JSX.Element {
  const [allowed, setAllowed] = useState(false)
  const [forced, setForced] = useState(false)
  const [failed, setFailed] = useState(false)
  const container = useRef<HTMLDivElement>(null)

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

  const show = Boolean(mapsKey) && (allowed || forced) && markers.length > 0

  useEffect(() => {
    const element = container.current
    if (!show || !element) return
    let cancelled = false
    const pins: google.maps.Marker[] = []
    loadMapLibraries()
      .then(({ maps, marker }) => {
        if (cancelled) return
        const map = new maps.Map(element, { center: { lat: 20, lng: 0 }, zoom: 2, streetViewControl: false })
        const info = new maps.InfoWindow()
        const bounds = new google.maps.LatLngBounds()
        for (const m of markers) {
          const position = { lat: m.lat, lng: m.lng }
          const pin = new marker.Marker({ map, position, title: m.title })
          pin.addListener('click', () => {
            info.setContent(popup(m))
            info.open({ map, anchor: pin })
          })
          pins.push(pin)
          bounds.extend(position)
        }
        if (markers.length === 1) {
          map.setCenter(bounds.getCenter())
          map.setZoom(12)
        } else {
          map.fitBounds(bounds, 48)
        }
      })
      .catch(() => setFailed(true))
    return () => {
      cancelled = true
      for (const pin of pins) pin.setMap(null)
    }
  }, [show, markers])

  if (markers.length === 0) {
    return (
      <EmptyState title="Nothing to show on the map">
        {withoutLocation > 0
          ? `None of the ${withoutLocation} ${noun} found has a location on the map yet.`
          : 'Try changing your filters.'}
      </EmptyState>
    )
  }

  return (
    <div className="flex flex-col gap-xs">
      {show && !failed ? (
        <div ref={container} className="bg-surface min-h-thread w-full" role="region" aria-label={`Map of ${noun}`} />
      ) : (
        <div className="bg-surface flex min-h-thread flex-col items-center justify-center gap-sm p-xl text-center">
          <Icon icon={MapPin} size="lg" />
          <p className="text-body">
            {failed
              ? 'The map could not be loaded.'
              : mapsKey
                ? 'The map is provided by Google. Accept the maps cookies, or show it for this visit only.'
                : 'The map is not available.'}
          </p>
          {mapsKey && !failed ? (
            <Button variant="ghost" size="sm" onPress={() => setForced(true)}>
              Show map
            </Button>
          ) : null}
        </div>
      )}
      <p className="text-hint">
        {markers.length} {noun} on the map
        {withoutLocation > 0 ? `, ${withoutLocation} without a location` : ''}.
      </p>
    </div>
  )
}
