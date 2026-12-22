'use client'

import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react'
import { List, X, Play, Sparkles } from 'lucide-react'
import { TripMap, type FlyTarget } from './TripMap'
import { Sidebar } from './Sidebar'
import { ReplayControls } from './ReplayControls'
import type { CheckIn, Photo } from '@/lib/db'
import { haversineKm, type PhotoCluster } from '@/lib/geo'
import { TRIP_COMPLETE } from '@/lib/trip'

const REPLAY_PHOTO_RADIUS_KM = 15

interface Props {
  initialCheckIns: CheckIn[]
  photos: Photo[]
  // Server-rendered title + stats, shown in the top-left card.
  header: ReactNode
}

export function TripView({ initialCheckIns, photos, header }: Props) {
  const [checkIns, setCheckIns] = useState(initialCheckIns)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [flyToTarget, setFlyToTarget] = useState<FlyTarget | null>(null)
  const [selectedCluster, setSelectedCluster] = useState<PhotoCluster | null>(null)
  // Replay: index of the stop being shown, or null when not replaying.
  const [replayIndex, setReplayIndex] = useState<number | null>(null)
  const [replayPlaying, setReplayPlaying] = useState(false)
  const [fitAllKey, setFitAllKey] = useState(0)

  const fetchCheckIns = useCallback(async () => {
    try {
      const res = await fetch('/api/check-ins')
      if (res.ok) setCheckIns(await res.json())
    } catch {
      // silently ignore
    }
  }, [])

  // Poll for new check-ins, but only while the tab is actually visible —
  // background tabs polling every minute kept the Neon compute endpoint
  // permanently awake and burned through the free-tier compute quota.
  useEffect(() => {
    // Nothing changes once the trip is over, so don't poll at all.
    if (TRIP_COMPLETE) return
    let interval: ReturnType<typeof setInterval> | null = null

    const startPolling = () => {
      if (interval) return
      interval = setInterval(fetchCheckIns, 5 * 60 * 1000)
    }
    const stopPolling = () => {
      if (interval) clearInterval(interval)
      interval = null
    }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling()
      } else {
        fetchCheckIns()
        startPolling()
      }
    }

    fetchCheckIns()
    if (!document.hidden) startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchCheckIns])

  const handleFlyTo = useCallback((lat: number, lng: number) => {
    setFlyToTarget({ lat, lng })
  }, [])

  const highlights = useMemo(() => photos.filter((p) => p.featured), [photos])
  const openHighlights = useCallback(() => {
    if (highlights.length === 0) return
    setSidebarOpen(false)
    setSelectedCluster({
      lat: highlights[0].lat,
      lng: highlights[0].lng,
      photos: highlights,
      title: `Trip highlights (${highlights.length})`,
    })
  }, [highlights])

  const replayStop = replayIndex !== null ? checkIns[replayIndex] : undefined

  // Photos taken near the current replay stop.
  const replayPhotos = useMemo(() => {
    if (!replayStop) return []
    return photos
      .filter((p) => haversineKm(p.lat, p.lng, replayStop.lat, replayStop.lng) < REPLAY_PHOTO_RADIUS_KM)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }, [replayStop, photos])

  const startReplay = useCallback(() => {
    if (checkIns.length === 0) return
    setSidebarOpen(false)
    setSelectedCluster(null)
    setReplayIndex(0)
    setReplayPlaying(true)
  }, [checkIns.length])

  const stopReplay = useCallback(() => {
    setReplayIndex(null)
    setReplayPlaying(false)
    setFitAllKey((k) => k + 1)
  }, [])

  // Fly to each stop as the replay moves along.
  useEffect(() => {
    if (!replayStop) return
    setFlyToTarget({ lat: replayStop.lat, lng: replayStop.lng, zoom: 7, duration: 1800 })
  }, [replayStop])

  // Auto-advance while playing; linger longer on stops with a note or photos.
  useEffect(() => {
    if (replayIndex === null || !replayPlaying || selectedCluster) return
    const isLast = replayIndex >= checkIns.length - 1
    const stop = checkIns[replayIndex]
    const delay = 2600 + (stop?.note ? 2000 : 0) + (replayPhotos.length ? 1200 : 0)
    const timer = setTimeout(() => {
      if (isLast) {
        setReplayPlaying(false)
        setFitAllKey((k) => k + 1)
      } else {
        setReplayIndex(replayIndex + 1)
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [replayIndex, replayPlaying, selectedCluster, checkIns, replayPhotos.length])

  const togglePlay = useCallback(() => {
    if (replayIndex !== null && replayIndex >= checkIns.length - 1 && !replayPlaying) {
      // Finished: play again from the start.
      setReplayIndex(0)
      setReplayPlaying(true)
      return
    }
    setReplayPlaying((p) => !p)
  }, [replayIndex, replayPlaying, checkIns.length])

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <TripMap
        checkIns={checkIns}
        photos={photos}
        flyToTarget={flyToTarget}
        fitAllKey={fitAllKey}
        replayIndex={replayIndex}
        selectedCluster={selectedCluster}
        onSelectCluster={setSelectedCluster}
      />

      {replayStop && replayIndex !== null ? (
        <ReplayControls
          stop={replayStop}
          index={replayIndex}
          total={checkIns.length}
          startDate={checkIns[0].created_at}
          photos={replayPhotos}
          playing={replayPlaying}
          onTogglePlay={togglePlay}
          onPrev={() => setReplayIndex(Math.max(0, replayIndex - 1))}
          onNext={() => setReplayIndex(Math.min(checkIns.length - 1, replayIndex + 1))}
          onClose={stopReplay}
          onOpenPhotos={() =>
            setSelectedCluster({ lat: replayStop.lat, lng: replayStop.lng, photos: replayPhotos })
          }
        />
      ) : (
        checkIns.length > 1 && (
          <button
            onClick={startReplay}
            className="absolute bottom-6 left-4 z-20 flex items-center gap-2 rounded-full bg-blue-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-colors hover:bg-blue-600 sm:left-4"
          >
            <Play className="h-4 w-4" />
            <span>Replay<span className="hidden sm:inline"> the trip</span></span>
          </button>
        )
      )}

      <div className="absolute left-3 top-3 z-10 max-w-[70vw] rounded-xl bg-white/90 px-3 py-2 shadow-lg backdrop-blur-sm sm:left-4 sm:top-4 sm:max-w-none sm:px-4 sm:py-3">
        {header}
        {highlights.length > 0 && (
          <button
            onClick={openHighlights}
            className="mt-2 flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            See the highlights
          </button>
        )}
      </div>

      <Sidebar
        open={sidebarOpen}
        highlights={highlights}
        onOpenHighlights={openHighlights}
        onClose={() => setSidebarOpen(false)}
        checkIns={checkIns}
        photos={photos}
        onFlyTo={handleFlyTo}
        onSelectCluster={setSelectedCluster}
      />

      {/* Browse toggle — bottom-centre on mobile, right-middle on desktop */}
      {replayIndex === null && <button
        onClick={() => setSidebarOpen((o) => !o)}
        aria-label={sidebarOpen ? 'Close browser' : 'Open browser'}
        className={`
          absolute z-30 flex items-center gap-2 rounded-full bg-white shadow-lg
          font-medium text-gray-700 transition-all hover:bg-gray-50
          /* mobile: bottom centre pill */
          bottom-6 left-1/2 -translate-x-1/2 px-4 py-2.5 text-sm
          /* desktop: right side tab, moves with sidebar */
          sm:bottom-auto sm:left-auto sm:translate-x-0 sm:top-1/2 sm:-translate-y-1/2 sm:px-3 sm:py-2 sm:text-sm
          ${sidebarOpen ? 'sm:right-[336px]' : 'sm:right-4'}
        `}
        style={{ transition: 'right 0.3s ease-in-out' }}
      >
        {sidebarOpen ? <X className="h-4 w-4" /> : <List className="h-4 w-4" />}
        <span>{sidebarOpen ? 'Close' : 'Browse'}</span>
      </button>}
    </div>
  )
}
