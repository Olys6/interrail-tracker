import dynamicImport from 'next/dynamic'
import { getCheckIns, getPhotos } from '@/lib/db'
import type { CheckIn, Photo } from '@/lib/db'
import { StatsBanner } from '@/components/map/StatsBanner'
import { summarizeTrip, TRIP_COMPLETE } from '@/lib/trip'

export const dynamic = 'force-dynamic'

const TripView = dynamicImport(
  () => import('@/components/map/TripView').then((m) => m.TripView),
  { ssr: false, loading: () => <div className="h-screen w-full animate-pulse bg-gray-100" /> }
)

export default async function HomePage() {
  let checkIns: CheckIn[]
  let photos: Photo[]
  try {
    ;[checkIns, photos] = await Promise.all([getCheckIns(), getPhotos()])
  } catch {
    return (
      <main className="flex h-screen w-full items-center justify-center bg-gray-50 px-4">
        <div className="max-w-sm text-center">
          <p className="text-4xl">🚂💤</p>
          <h1 className="mt-3 text-lg font-bold text-gray-900">Trip map is taking a nap</h1>
          <p className="mt-2 text-sm text-gray-500">
            We couldn&apos;t reach the database just now — this is usually temporary. Try
            refreshing in a few minutes.
          </p>
        </div>
      </main>
    )
  }

  const summary = summarizeTrip(checkIns, photos)

  return (
    <main className="relative">
      <TripView
        initialCheckIns={checkIns}
        photos={photos}
        header={
          <>
            <h1 className="text-sm font-bold text-gray-900">Oliver&apos;s Interrail Trip</h1>
            {summary.dateRange && (
              <p className="mt-0.5 text-xs text-gray-500">
                {summary.dateRange}
                {TRIP_COMPLETE && (
                  <span className="ml-1.5 rounded-full bg-green-100 px-1.5 py-0.5 font-medium text-green-700">
                    Completed
                  </span>
                )}
              </p>
            )}
            {checkIns.length > 0 ? (
              <StatsBanner summary={summary} />
            ) : (
              <p className="mt-0.5 text-xs text-gray-500">Trip hasn&apos;t started yet</p>
            )}
          </>
        }
      />
    </main>
  )
}
