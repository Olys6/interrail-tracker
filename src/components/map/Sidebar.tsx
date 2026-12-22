'use client'

import { useMemo } from 'react'
import Image from 'next/image'
import { X, MapPin, Camera, Sparkles } from 'lucide-react'
import { clusterPhotos, type PhotoCluster } from '@/lib/geo'
import type { CheckIn, Photo } from '@/lib/db'
import { Guestbook } from './Guestbook'
import { groupIntoLegs, countryFlag, formatDay, formatDateRange, tripDay } from '@/lib/trip'

interface Props {
  open: boolean
  highlights: Photo[]
  onOpenHighlights: () => void
  onClose: () => void
  checkIns: CheckIn[]
  photos: Photo[]
  onFlyTo: (lat: number, lng: number) => void
  onSelectCluster: (cluster: PhotoCluster) => void
}

export function Sidebar({ open, highlights, onOpenHighlights, onClose, checkIns, photos, onFlyTo, onSelectCluster }: Props) {
  const clusters = useMemo(() => clusterPhotos(photos), [photos])
  const legs = useMemo(() => groupIntoLegs(checkIns), [checkIns])
  const startDate = checkIns[0]?.created_at

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Panel — slides from right on all screen sizes, full-width on mobile */}
      <div
        className={`fixed right-0 top-0 z-40 h-full w-full transform bg-white shadow-2xl transition-transform duration-300 ease-in-out sm:w-80 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-100 px-4 py-4">
            <h2 className="font-semibold text-gray-900">The trip, day by day</h2>
            <button
              onClick={onClose}
              className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Highlights */}
            {highlights.length > 0 && (
              <>
                <div className="px-4 py-4">
                  <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    Highlights ({highlights.length})
                  </div>
                  <button onClick={onOpenHighlights} className="grid w-full grid-cols-3 gap-1.5">
                    {highlights.slice(0, 6).map((photo, i) => (
                      // Same iOS Safari containing-block workaround as the photo tiles below.
                      <span key={photo.id} className="relative block h-0 w-full overflow-hidden rounded-lg bg-gray-100 pt-[100%]">
                        <Image
                          src={photo.blob_url}
                          alt={photo.caption || 'Trip highlight'}
                          fill
                          sizes="(max-width: 640px) 30vw, 90px"
                          className="object-cover"
                        />
                        {i === 5 && highlights.length > 6 && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">
                            +{highlights.length - 6}
                          </span>
                        )}
                      </span>
                    ))}
                  </button>
                </div>
                <div className="border-t border-gray-100" />
              </>
            )}

            {/* Stops */}
            <div className="px-4 py-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                <MapPin className="h-3.5 w-3.5" />
                Route ({checkIns.length} stops)
              </div>

              {checkIns.length === 0 || !startDate ? (
                <p className="text-sm text-gray-400">No stops yet.</p>
              ) : (
                <div className="flex flex-col gap-5">
                  {legs.map((leg, li) => (
                    <section key={li}>
                      <h3 className="mb-2 flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900">
                          <span className="mr-1.5">{countryFlag(leg.country)}</span>
                          {leg.country ?? 'Unknown'}
                        </span>
                        <span className="shrink-0 text-xs text-gray-400">
                          {formatDateRange(leg.stops[0].created_at, leg.stops.at(-1)!.created_at, false)}
                        </span>
                      </h3>
                      <ol className="relative ml-1 border-l border-gray-200">
                        {leg.stops.map((c) => (
                          <li key={c.id} className="mb-3 ml-4 last:mb-0">
                            <div className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full border-2 border-white bg-blue-500" />
                            <button
                              onClick={() => { onFlyTo(c.lat, c.lng); onClose() }}
                              className="group text-left"
                            >
                              <p className="text-sm font-medium text-gray-800 group-hover:text-blue-600">
                                {c.place_name || `${c.lat.toFixed(3)}, ${c.lng.toFixed(3)}`}
                              </p>
                              <p className="text-xs text-gray-400">
                                Day {tripDay(c.created_at, startDate)} · {formatDay(c.created_at, { weekday: 'short' })}
                              </p>
                            </button>
                            {c.note && (
                              <p className="mt-1 whitespace-pre-line text-sm italic leading-snug text-gray-600">
                                {c.note}
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-100" />

            {/* Photos */}
            <div className="px-4 py-4">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                <Camera className="h-3.5 w-3.5" />
                Photos ({photos.length})
              </div>

              {clusters.length === 0 ? (
                <p className="text-sm text-gray-400">No photos yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 pb-4 sm:grid-cols-2">
                  {clusters.map((cluster, i) => (
                    <button
                      key={i}
                      onClick={() => { onFlyTo(cluster.lat, cluster.lng); onSelectCluster(cluster); onClose() }}
                      className="group block w-full text-left"
                    >
                      {/* The square frame is a <span>, not the <button> itself:
                          WebKit doesn't make a button a containing block for
                          absolutely positioned children, so on iOS Safari a
                          `fill` image inside one escaped its tile and the
                          photos piled up on top of each other. pt-[100%] on a
                          zero-height box instead of aspect-square keeps the
                          tiles square on older iOS too. */}
                      <span className="relative block h-0 w-full overflow-hidden rounded-xl bg-gray-100 pt-[100%]">
                        <Image
                          src={cluster.photos[0].blob_url}
                          alt={cluster.photos[0].caption || 'Trip photo'}
                          fill
                          sizes="(max-width: 640px) 45vw, 140px"
                          className="object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        {cluster.photos.length > 1 && (
                          <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-xs font-semibold text-white">
                            +{cluster.photos.length - 1}
                          </span>
                        )}
                        {cluster.photos[0].caption && (
                          <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/60 p-2">
                            <span className="block truncate text-xs text-white">{cluster.photos[0].caption}</span>
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-100" />

            {/* Guestbook */}
            <div className="px-4 py-4">
              <Guestbook />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
