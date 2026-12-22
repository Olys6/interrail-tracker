import { getCheckIns, getPhotos } from '@/lib/db'
import type { CheckIn, Photo } from '@/lib/db'
import { CheckInButton } from '@/components/admin/CheckInButton'
import { CheckInList } from '@/components/admin/CheckInList'
import { PhotoUploadForm } from '@/components/admin/PhotoUploadForm'
import { PhotoGrid } from '@/components/admin/PhotoGrid'
import { LogoutButton } from '@/components/admin/LogoutButton'
import { MapPin, Camera } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  let checkIns: CheckIn[]
  let photos: Photo[]
  try {
    ;[checkIns, photos] = await Promise.all([getCheckIns(), getPhotos()])
  } catch {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="max-w-sm rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-3xl">🛠️</p>
          <h1 className="mt-2 text-base font-bold text-gray-900">Can&apos;t reach the database</h1>
          <p className="mt-2 text-sm text-gray-500">
            The trip database is temporarily unavailable (often a Neon compute-quota or
            cold-start issue). Try refreshing in a minute.
          </p>
          <a
            href="/admin"
            className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Try again
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <h1 className="text-sm font-bold text-gray-900">Trip Admin</h1>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
            >
              Public map
            </a>
            <a
              href="/api/admin/export"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100"
            >
              Download backup
            </a>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-3 sm:p-4">
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          {/* Check-ins panel */}
          <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-500" />
              <h2 className="text-sm font-semibold text-gray-900">Location Check-In</h2>
            </div>
            <CheckInButton />
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                History ({checkIns.length})
              </p>
              <CheckInList checkIns={checkIns} />
            </div>
          </div>

          {/* Photos panel */}
          <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-gray-900">Upload Photos</h2>
            </div>
            <PhotoUploadForm checkIns={checkIns} />
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                Gallery ({photos.length})
              </p>
              <PhotoGrid photos={photos} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
