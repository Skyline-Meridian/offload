'use client'

import { MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { acceptedCategory } from 'vanilla-cookieconsent'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { loadMapLibraries, mapId, mapsKey } from '@/lib/google-maps'

export type MapView = {
  latitude: number
  longitude: number
  zoom: number
  /** Changes whenever the map should move to this view again, even when the numbers are the same. */
  key: number
}

type Props = {
  /** Where the map looks. The map moves only when `key` changes, so dragging the pin does not reset the zoom. */
  view: MapView
  /** Where the pin stands. */
  pin: { latitude: number; longitude: number }
  /** Called when the person drags the pin or clicks the map. */
  onMove: (latitude: number, longitude: number) => void
}

type Position =
  google.maps.LatLng | google.maps.LatLngLiteral | google.maps.LatLngAltitude | google.maps.LatLngAltitudeLiteral

function toLiteral(position: Position | null | undefined): { lat: number; lng: number } | null {
  if (!position) return null
  const lat = typeof position.lat === 'function' ? position.lat() : position.lat
  const lng = typeof position.lng === 'function' ? position.lng() : position.lng
  return { lat, lng }
}

/**
 * A Google map with one pin that the person can drag, or move by clicking the map. It loads only after the "maps"
 * cookie category is accepted, or when the person asks for the map.
 */
export function PinMap({ view, pin, onMove }: Props): React.JSX.Element {
  const [allowed, setAllowed] = useState(false)
  const [forced, setForced] = useState(false)
  const [failed, setFailed] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null)
  const latest = useRef({ view, pin, onMove })
  useEffect(() => {
    latest.current = { view, pin, onMove }
  })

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

  const show = Boolean(mapsKey) && (allowed || forced)

  useEffect(() => {
    const element = container.current
    if (!show || !element) return
    let cancelled = false
    loadMapLibraries()
      .then(({ maps, marker: markerLibrary }) => {
        if (cancelled) return
        const start = latest.current
        const instance = new maps.Map(element, {
          mapId,
          center: { lat: start.view.latitude, lng: start.view.longitude },
          zoom: start.view.zoom,
          streetViewControl: false,
          mapTypeControl: false,
        })
        const pinElement = new markerLibrary.AdvancedMarkerElement({
          map: instance,
          position: { lat: start.pin.latitude, lng: start.pin.longitude },
          gmpDraggable: true,
          title: 'Drag the pin to the right spot',
        })
        pinElement.addListener('dragend', () => {
          const at = toLiteral(pinElement.position)
          if (at) latest.current.onMove(at.lat, at.lng)
        })
        instance.addListener('click', (event: google.maps.MapMouseEvent) => {
          const at = toLiteral(event.latLng)
          if (!at) return
          pinElement.position = at
          latest.current.onMove(at.lat, at.lng)
        })
        map.current = instance
        marker.current = pinElement
      })
      .catch(() => setFailed(true))
    return () => {
      cancelled = true
      if (marker.current) marker.current.map = null
      marker.current = null
      map.current = null
    }
  }, [show])

  useEffect(() => {
    if (marker.current) marker.current.position = { lat: pin.latitude, lng: pin.longitude }
  }, [pin.latitude, pin.longitude])

  useEffect(() => {
    if (!map.current) return
    map.current.setCenter({ lat: view.latitude, lng: view.longitude })
    map.current.setZoom(view.zoom)
    // Only a new view key moves the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.key])

  if (show && !failed) {
    return (
      <div ref={container} className="bg-surface h-pin-map w-full" role="region" aria-label="Map to place the pin on" />
    )
  }
  return (
    <div className="bg-surface flex h-pin-map flex-col items-center justify-center gap-sm p-xl text-center">
      <Icon icon={MapPin} size="lg" />
      <p className="text-body">
        {failed
          ? 'The map could not be loaded.'
          : mapsKey
            ? 'The map is provided by Google. Accept the maps cookies, or show it for now.'
            : 'The map is not available.'}
      </p>
      {mapsKey && !failed ? (
        <Button variant="ghost" size="sm" onPress={() => setForced(true)}>
          Show map
        </Button>
      ) : null}
    </div>
  )
}
