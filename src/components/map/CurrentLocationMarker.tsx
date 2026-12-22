'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { CheckIn } from '@/lib/db'

export function CurrentLocationMarker({ checkIn }: { checkIn?: CheckIn }) {
  if (!checkIn) return null

  return (
    <Marker latitude={checkIn.lat} longitude={checkIn.lng} anchor="center">
      <div className="relative flex items-center justify-center">
        <div className="absolute h-12 w-12 animate-ping rounded-full bg-blue-400 opacity-40" />
        <div className="h-6 w-6 rounded-full border-3 border-white bg-blue-500 shadow-xl" />
      </div>
    </Marker>
  )
}

// Once the trip is over there is no "current" location: mark where it
// started and where it finished instead.
export function StartFinishMarkers({ start, finish }: { start?: CheckIn; finish?: CheckIn }) {
  if (!start || !finish) return null
  const sameSpot = start.id === finish.id

  return (
    <>
      {!sameSpot && (
        <Marker latitude={start.lat} longitude={start.lng} anchor="bottom">
          <EndpointPin emoji="🚂" label="Start" place={start.place_name} />
        </Marker>
      )}
      <Marker latitude={finish.lat} longitude={finish.lng} anchor="bottom">
        <EndpointPin emoji="🏁" label="Finish" place={finish.place_name} />
      </Marker>
    </>
  )
}

function EndpointPin({ emoji, label, place }: { emoji: string; label: string; place: string | null }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-semibold text-gray-800 shadow-lg">
        <span className="text-sm leading-none">{emoji}</span>
        <span>{label}{place ? ` · ${place}` : ''}</span>
      </div>
      <div className="h-2 w-0.5 bg-white shadow" />
    </div>
  )
}
