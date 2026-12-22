'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Star, Trash2 } from 'lucide-react'
import Image from 'next/image'
import type { Photo } from '@/lib/db'

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<number | null>(null)
  const [starring, setStarring] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleDelete = async (id: number) => {
    setDeleting(id)
    await fetch(`/api/photos/${id}`, { method: 'DELETE' })
    router.refresh()
    setDeleting(null)
  }

  const handleToggleFeatured = async (photo: Photo) => {
    setStarring(photo.id)
    setError(null)
    const res = await fetch(`/api/photos/${photo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: !photo.featured }),
    })
    if (!res.ok) setError("Couldn't update highlights — has the `featured` column migration been run?")
    router.refresh()
    setStarring(null)
  }

  if (photos.length === 0) {
    return <p className="text-sm text-gray-400">No photos uploaded yet.</p>
  }

  const featuredCount = photos.filter((p) => p.featured).length

  return (
    <div>
      <p className="mb-2 text-xs text-gray-500">
        Tap ★ to pick highlights — they&apos;re shown first on the public page.
        {featuredCount > 0 && <span className="ml-1 font-medium text-amber-600">{featuredCount} picked</span>}
      </p>
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((photo) => (
          <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100">
            <Image
              src={photo.blob_url}
              alt={photo.caption || 'Trip photo'}
              fill
              sizes="(max-width: 640px) 50vw, 33vw"
              className="object-cover"
            />
            {photo.caption && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 p-2">
                <p className="truncate text-xs text-white">{photo.caption}</p>
              </div>
            )}
            <button
              onClick={() => handleToggleFeatured(photo)}
              disabled={starring === photo.id}
              aria-label={photo.featured ? 'Remove from highlights' : 'Add to highlights'}
              aria-pressed={!!photo.featured}
              className={`absolute left-1.5 top-1.5 rounded-full p-1 transition-colors disabled:opacity-40 ${
                photo.featured ? 'bg-amber-400 text-white' : 'bg-black/40 text-white hover:bg-black/60'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${photo.featured ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={() => handleDelete(photo.id)}
              disabled={deleting === photo.id}
              aria-label="Delete photo"
              className="absolute right-1.5 top-1.5 rounded-full bg-black/50 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
