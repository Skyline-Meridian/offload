'use client'

import { MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { acceptedCategory } from 'vanilla-cookieconsent'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { loadMapLibraries, mapId, mapsKey } from '@/lib/google-maps'
import { routes } from '@/lib/routes'
import type { MapMarker } from '@/lib/view-models/map'

type Props = {
  markers: MapMarker[]
  /** Listed results that have no position, so they are not on the map. */
  withoutLocation: number
  /** Name of the things on the map, for the label: "clubs". */
  noun: string
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** The pin: a rugby ball (an outlined oval turned on its side, with its seam and stitches) on a round badge. */
function rugbyPin(title: string): HTMLElement {
  const pin = document.createElement('div')
  pin.className = 'map-pin'
  pin.title = title
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const ball = document.createElementNS(SVG_NS, 'g')
  ball.setAttribute('transform', 'rotate(-45 12 12)')
  const outline = document.createElementNS(SVG_NS, 'ellipse')
  outline.setAttribute('cx', '12')
  outline.setAttribute('cy', '12')
  outline.setAttribute('rx', '9.5')
  outline.setAttribute('ry', '5.5')
  const seam = document.createElementNS(SVG_NS, 'path')
  seam.setAttribute('d', 'M2.5 12h19M8.5 10.2v3.6M12 9.6v4.8M15.5 10.2v3.6')
  ball.append(outline, seam)
  svg.append(ball)
  pin.append(svg)
  return pin
}

/** The badge that stands for several pins close together. It shows how many there are. */
function clusterBadge(count: number): HTMLElement {
  const badge = document.createElement('div')
  badge.className = 'map-cluster'
  badge.textContent = String(count)
  return badge
}

/**
 * What a pin shows when it is clicked: the logo and the name, and the whole block is a link to the page of the
 * organisation. Built from nodes, not markup, so a name can never become HTML.
 */
function popup(marker: MapMarker, open: (href: string) => void): HTMLElement {
  const link = document.createElement('a')
  link.className = 'map-popup'
  link.href = marker.href
  if (marker.logoFileId) {
    const logo = document.createElement('img')
    logo.src = routes.media(marker.logoFileId, 'avatar')
    logo.alt = ''
    link.append(logo)
  }
  const text = document.createElement('span')
  const name = document.createElement('strong')
  name.textContent = marker.title
  text.append(name)
  if (marker.subtitle) {
    const sub = document.createElement('small')
    sub.textContent = marker.subtitle
    text.append(sub)
  }
  link.append(text)
  // A plain click moves within the app; a click with a modifier key still opens a new tab.
  link.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    open(marker.href)
  })
  return link
}

/**
 * The map tab of a listing: a rugby ball for each result with a position, and a numbered badge where several are close
 * together (Google's marker clustering). Clicking a ball shows the logo and name, which link to the page. The Google
 * map loads only after the visitor accepts the "maps" cookie category (or asks for the map), as on every other page
 * with a map.
 */
export function ListingMap({ markers, withoutLocation, noun }: Props): React.JSX.Element {
  const router = useRouter()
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
    let cleanup = (): void => undefined
    Promise.all([loadMapLibraries(), import('@googlemaps/markerclusterer')])
      .then(([{ maps, marker }, { MarkerClusterer }]) => {
        if (cancelled) return
        const map = new maps.Map(element, {
          mapId,
          center: { lat: 20, lng: 0 },
          zoom: 2,
          streetViewControl: false,
        })
        const info = new maps.InfoWindow({ disableAutoPan: false })
        const bounds = new google.maps.LatLngBounds()
        const pins = markers.map((m) => {
          const position = { lat: m.lat, lng: m.lng }
          const pin = new marker.AdvancedMarkerElement({
            position,
            content: rugbyPin(m.title),
            title: m.title,
            gmpClickable: true,
          })
          pin.addEventListener('gmp-click', () => {
            info.setContent(popup(m, (href) => router.push(href)))
            info.open({ map, anchor: pin })
          })
          bounds.extend(position)
          return pin
        })
        const clusterer = new MarkerClusterer({
          map,
          markers: pins,
          renderer: {
            render: ({ count, position }) =>
              new marker.AdvancedMarkerElement({ position, content: clusterBadge(count), zIndex: 1000 + count }),
          },
        })
        if (markers.length === 1) {
          map.setCenter(bounds.getCenter())
          map.setZoom(12)
        } else {
          map.fitBounds(bounds, 48)
        }
        cleanup = () => {
          info.close()
          clusterer.clearMarkers()
          clusterer.setMap(null)
          for (const pin of pins) pin.map = null
        }
      })
      .catch(() => setFailed(true))
    return () => {
      cancelled = true
      cleanup()
    }
  }, [show, markers, router])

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
