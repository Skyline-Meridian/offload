/** One pin on the map tab of a listing. */
export type MapMarker = { id: string; title: string; subtitle: string | null; href: string; lat: number; lng: number }

export type MapMarkers = { markers: MapMarker[]; withoutLocation: number }
