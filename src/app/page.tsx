import dynamicImport from 'next/dynamic'
import { getCheckIns, getPhotos } from '@/lib/db'
import type { CheckIn, Photo } from '@/lib/db'
import { StatsBanner } from '@/components/map/StatsBanner'
import { summarizeTrip, TRIP_COMPLETE } from '@/lib/trip'

// Static: rendered at build time and served from the cache, so visitors
// never wake the database. Admin/MCP edits call revalidateTag(), which
// re-renders the page in the background.
// force-static: the Neon driver sends its queries as `cache: 'no-store'`
// fetches, which would otherwise make Next.js bail out of static rendering
// (failing the build). Under force-static those fetches still skip the
// fetch cache, so reads are always fresh when the page re-renders.
export const dynamic = 'force-static'
export const revalidate = false

const TripView = dynamicImport(
  () => import('@/components/map/TripView').then((m) => m.TripView),
  { ssr: false, loading: () => <div className="h-screen w-full animate-pulse bg-gray-100" /> }
)

export default async function HomePage() {
  // No try/catch on purpose: if the database is unreachable, failing here
  // makes a build fail (the previous deployment stays live) and makes a
  // background re-render keep serving the last good page — instead of
  // caching an error page as the static homepage.
  const [checkIns, photos]: [CheckIn[], Photo[]] = await Promise.all([getCheckIns(), getPhotos()])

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
