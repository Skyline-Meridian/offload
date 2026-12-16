'use client'

import { importLibrary, setOptions } from '@googlemaps/js-api-loader'

/** The browser key. Without it no Google script is loaded and the map features stay off. */
export const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY

/**
 * The Map ID that advanced markers (the rugby pins) need. Create one in Google Cloud (Google Maps Platform > Map
 * Management) and set NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID. Google's `DEMO_MAP_ID` works for development and until then.
 */
export const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'

let configured = false

function configure(): void {
  if (!mapsKey) throw new Error('No Google Maps key')
  if (configured) return
  setOptions({ key: mapsKey, v: 'weekly', language: 'en-GB', region: 'GB' })
  configured = true
}

/** Each loads one Google Maps library. The loader is configured once, however many components ask. */
export async function loadPlacesLibrary(): Promise<google.maps.PlacesLibrary> {
  configure()
  return importLibrary('places')
}

export async function loadMapLibraries(): Promise<{
  maps: google.maps.MapsLibrary
  marker: google.maps.MarkerLibrary
}> {
  configure()
  const [maps, marker] = await Promise.all([importLibrary('maps'), importLibrary('marker')])
  return { maps, marker }
}
