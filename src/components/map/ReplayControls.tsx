'use client'

import Image from 'next/image'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { CheckIn, Photo } from '@/lib/db'
import { countryFlag, formatDay, tripDay } from '@/lib/trip'

interface Props {
  stop: CheckIn
  index: number
  total: number
  startDate: string
  photos: Photo[]
  playing: boolean
  onTogglePlay: () => void
  onPrev: () => void
  onNext: () => void
  onClose: () => void
  onOpenPhotos: (startIndex: number) => void
}

export function ReplayControls({
  stop, index, total, startDate, photos, playing,
  onTogglePlay, onPrev, onNext, onClose, onOpenPhotos,
}: Props) {
  return (
    <div className="absolute inset-x-3 bottom-4 z-30 mx-auto max-w-md rounded-2xl bg-white/95 p-3 shadow-2xl backdrop-blur-sm sm:bottom-6">
      {/* Progress */}
      <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-blue-500 transition-[width] duration-500"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-blue-600">
            Day {tripDay(stop.created_at, startDate)} · {formatDay(stop.created_at, { weekday: 'short' })}
            <span className="ml-1.5 text-gray-400">{index + 1} / {total}</span>
          </p>
          <h2 className="truncate text-base font-bold text-gray-900">
            <span className="mr-1.5">{countryFlag(stop.country)}</span>
            {stop.place_name || 'Somewhere along the way'}
            {stop.country && <span className="ml-1 text-sm font-normal text-gray-400">{stop.country}</span>}
          </h2>
        </div>
        <button
          onClick={onClose}
          aria-label="Stop replay"
          className="shrink-0 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {stop.note && (
        <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm italic leading-snug text-gray-600">
          {stop.note}
        </p>
      )}

      {photos.length > 0 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {photos.slice(0, 8).map((photo, i) => (
            <button
              key={photo.id}
              onClick={() => onOpenPhotos(i)}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100"
            >
              <Image
                src={photo.blob_url}
                alt={photo.caption || 'Trip photo'}
                fill
                sizes="56px"
                className="object-cover"
              />
              {i === 7 && photos.length > 8 && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">
                  +{photos.length - 8}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-center justify-center gap-2">
        <button
          onClick={onPrev}
          disabled={index === 0}
          aria-label="Previous stop"
          className="rounded-full p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
        >
          <SkipBack className="h-4 w-4" />
        </button>
        <button
          onClick={onTogglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
          className="rounded-full bg-blue-500 p-2.5 text-white shadow hover:bg-blue-600"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          onClick={onNext}
          disabled={index === total - 1}
          aria-label="Next stop"
          className="rounded-full p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-30"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
