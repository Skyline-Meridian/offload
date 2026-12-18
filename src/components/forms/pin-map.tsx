'use client'

import { MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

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
  /** Where the pin stands. Without it there is no pin until the person clicks the map. */
  pin: { latitude: number; longitude: number } | null
  /** Called when the person drags the pin or clicks the map. */
  onMove: (latitude: number, longitude: number) => void
  /** What the map is for, for screen readers: "Training ground". */
  label: string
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
 * A Google map with one pin that the person can drag, or move by clicking the map. It is part of the address form, so
 * it loads with the page, as the address search above it does.
 */
export function PinMap({ view, pin, onMove, label }: Props): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null)
  const latest = useRef({ view, pin, onMove })
  useEffect(() => {
    latest.current = { view, pin, onMove }
  })

  useEffect(() => {
    const element = container.current
    if (!mapsKey || !element) return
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
          map: start.pin ? instance : null,
          position: start.pin ? { lat: start.pin.latitude, lng: start.pin.longitude } : null,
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
          pinElement.map = instance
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
  }, [])

  const pinLatitude = pin?.latitude ?? null
  const pinLongitude = pin?.longitude ?? null
  useEffect(() => {
    const pinElement = marker.current
    if (!pinElement) return
    if (pinLatitude !== null && pinLongitude !== null) {
      pinElement.position = { lat: pinLatitude, lng: pinLongitude }
      pinElement.map = map.current
    } else {
      pinElement.map = null
    }
  }, [pinLatitude, pinLongitude])

  useEffect(() => {
    if (!map.current) return
    map.current.setCenter({ lat: view.latitude, lng: view.longitude })
    map.current.setZoom(view.zoom)
    // Only a new view key moves the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.key])

  if (failed || !mapsKey) {
    return (
      <div className="bg-surface flex h-pin-map flex-col items-center justify-center gap-sm p-xl text-center">
        <Icon icon={MapPin} size="lg" />
        <p className="text-body">{failed ? 'The map could not be loaded.' : 'The map is not available.'}</p>
      </div>
    )
  }
  return (
    <div
      ref={container}
      className="bg-surface h-pin-map w-full"
      role="region"
      aria-label={`Map of the ${label.toLowerCase()}`}
    />
  )
}
