/** One pin on the map tab of a listing. `logoFileId` is shown in the pop-up when it is set. */
export type MapMarker = {
  id: string
  title: string
  subtitle: string | null
  href: string
  lat: number
  lng: number
  logoFileId?: string | null
}

export type MapMarkers = { markers: MapMarker[]; withoutLocation: number }
