'use client'

import { useMemo, useEffect, useRef } from 'react'
import Map, { NavigationControl, type MapRef } from 'react-map-gl/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'
import { RouteLayer } from './RouteLayer'
import { CurrentLocationMarker, StartFinishMarkers } from './CurrentLocationMarker'
import { TRIP_COMPLETE } from '@/lib/trip'
import { PhotoClusterMarkers } from './PhotoClusterMarkers'
import { PhotoGalleryModal } from './PhotoGalleryModal'
import { clusterPhotos, type PhotoCluster } from '@/lib/geo'
import type { CheckIn, Photo } from '@/lib/db'

export interface FlyTarget {
  lat: number
  lng: number
  zoom?: number
  duration?: number
}

interface Props {
  checkIns: CheckIn[]
  photos: Photo[]
  flyToTarget: FlyTarget | null
  // Bumped to frame the whole route (e.g. when a replay ends).
  fitAllKey: number
  // Index of the stop a replay is showing, or null when not replaying.
  replayIndex: number | null
  selectedCluster: PhotoCluster | null
  onSelectCluster: (cluster: PhotoCluster | null) => void
}

function getInitialView(checkIns: CheckIn[]) {
  if (checkIns.length === 0) return { longitude: 15, latitude: 50, zoom: 4 }
  const lats = checkIns.map((c) => c.lat)
  const lngs = checkIns.map((c) => c.lng)
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2
  const spread = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs))
  const zoom = spread < 0.05 ? 12 : spread < 2 ? 7 : spread < 10 ? 5 : 4
  return { longitude: centerLng, latitude: centerLat, zoom }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function TripMap({
  checkIns, photos, flyToTarget, fitAllKey, replayIndex, selectedCluster, onSelectCluster,
}: Props) {
  const mapRef = useRef<MapRef>(null)
  const clusters = useMemo(() => clusterPhotos(photos), [photos])

  useEffect(() => {
    if (!flyToTarget || !mapRef.current) return
    mapRef.current.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: flyToTarget.zoom ?? 13,
      duration: prefersReducedMotion() ? 0 : flyToTarget.duration ?? 1200,
    })
  }, [flyToTarget])

  useEffect(() => {
    if (fitAllKey === 0 || !mapRef.current || checkIns.length === 0) return
    const lats = checkIns.map((c) => c.lat)
    const lngs = checkIns.map((c) => c.lng)
    mapRef.current.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 60, duration: prefersReducedMotion() ? 0 : 1500 }
    )
  }, [fitAllKey, checkIns])

  const replaying = replayIndex !== null

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
      initialViewState={getInitialView(checkIns)}
      mapStyle="mapbox://styles/mapbox/streets-v12"
      style={{ width: '100%', height: '100vh' }}
    >
      <NavigationControl position="top-right" />
      <RouteLayer checkIns={checkIns} progress={replayIndex} />
      {replaying ? (
        <CurrentLocationMarker checkIn={checkIns[replayIndex]} />
      ) : TRIP_COMPLETE ? (
        <StartFinishMarkers start={checkIns[0]} finish={checkIns.at(-1)} />
      ) : (
        <CurrentLocationMarker checkIn={checkIns.at(-1)} />
      )}
      <PhotoClusterMarkers clusters={clusters} onSelect={onSelectCluster} />
      {selectedCluster && (
        <PhotoGalleryModal cluster={selectedCluster} onClose={() => onSelectCluster(null)} />
      )}
    </Map>
  )
}
