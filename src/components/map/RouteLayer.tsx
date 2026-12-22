'use client'

import { Source, Layer } from 'react-map-gl/mapbox'
import type { CheckIn } from '@/lib/db'

function line(checkIns: CheckIn[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features:
      checkIns.length < 2
        ? []
        : [{
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: checkIns.map((c) => [c.lng, c.lat]) },
            properties: {},
          }],
  }
}

const LAYOUT = { 'line-join': 'round', 'line-cap': 'round' } as const

// `progress` is the index of the stop a replay has reached: the route is
// drawn in full but faint, with the travelled part on top in blue.
export function RouteLayer({ checkIns, progress }: { checkIns: CheckIn[]; progress: number | null }) {
  if (checkIns.length < 2) return null
  const replaying = progress !== null

  return (
    <>
      <Source id="route" type="geojson" data={line(checkIns)}>
        <Layer
          id="route-line"
          type="line"
          paint={{
            'line-color': replaying ? '#94a3b8' : '#3b82f6',
            'line-width': 3,
            'line-opacity': replaying ? 0.45 : 0.85,
            ...(replaying ? { 'line-dasharray': [2, 2] } : {}),
          }}
          layout={LAYOUT}
        />
      </Source>
      {replaying && (
        <Source id="route-progress" type="geojson" data={line(checkIns.slice(0, progress + 1))}>
          <Layer
            id="route-progress-line"
            type="line"
            paint={{ 'line-color': '#3b82f6', 'line-width': 4, 'line-opacity': 0.95 }}
            layout={LAYOUT}
          />
        </Source>
      )}
    </>
  )
}
