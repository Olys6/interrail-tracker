import { ImageResponse } from 'next/og'
import { getCheckIns, getPhotos } from '@/lib/db'
import { summarizeTrip, plural, TRIP_COMPLETE } from '@/lib/trip'

// force-static: the Neon driver sends its queries as `cache: 'no-store'`
// fetches, which would otherwise make Next.js bail out of static rendering
// (failing the build). Under force-static those fetches still skip the
// fetch cache, so reads are always fresh when the page re-renders.
export const dynamic = 'force-static'
export const revalidate = false
export const runtime = 'nodejs'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = "Oliver's Interrail Trip"

export default async function Image() {
  let eyebrow = TRIP_COMPLETE ? 'Interrail · Trip complete' : 'Live Trip Tracker'
  let headline = 'Somewhere in Europe'
  let stats: string[] = []

  try {
    const [checkIns, photos] = await Promise.all([getCheckIns(), getPhotos()])
    const summary = summarizeTrip(checkIns, photos)
    const first = checkIns[0]?.place_name
    const last = checkIns.at(-1)?.place_name

    if (TRIP_COMPLETE) {
      if (summary.dateRange) eyebrow = `Interrail · ${summary.dateRange}`
      if (first && last && first !== last) headline = `${first} → ${last}`
      stats = [
        `${summary.distanceKm.toLocaleString('en-GB')} km`,
        ...(summary.countries.length ? [plural(summary.countries.length, 'country', 'countries')] : []),
        plural(summary.days, 'day'),
        plural(summary.photos, 'photo'),
      ]
    } else {
      headline = last ? `Currently in ${last}` : 'Trip starting soon'
      stats = [plural(summary.stops, 'stop'), plural(summary.photos, 'photo')]
    }
  } catch {
    // Render a sensible default if the DB query fails
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
          padding: '80px 96px',
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a9f 50%, #1a4a7a 100%)',
          position: 'relative',
        }}
      >
        {/* Decorative circle top-right */}
        <div
          style={{
            position: 'absolute',
            top: '-80px',
            right: '-80px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
          }}
        />
        {/* Decorative circle bottom-left */}
        <div
          style={{
            position: 'absolute',
            bottom: '-60px',
            left: '-60px',
            width: '280px',
            height: '280px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
          }}
        />

        {/* Train icon row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: '24px',
          }}
        >
          <span style={{ fontSize: '36px', marginRight: '12px' }}>🚂</span>
          <span
            style={{
              fontSize: '22px',
              color: 'rgba(255,255,255,0.65)',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              fontWeight: 600,
            }}
          >
            {eyebrow}
          </span>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: '68px',
            fontWeight: 800,
            color: '#ffffff',
            lineHeight: 1.1,
            marginBottom: '32px',
          }}
        >
          Oliver&apos;s Interrail Trip
        </div>

        {/* Current location */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: '48px',
            fontWeight: 700,
            color: '#7dd3fc',
            marginBottom: '40px',
          }}
        >
          <span style={{ marginRight: '12px' }}>📍</span>
          <span>{headline}</span>
        </div>

        {/* Stats pill */}
        {stats.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255,255,255,0.12)',
              borderRadius: '48px',
              padding: '14px 32px',
            }}
          >
            {stats.map((stat, i) => (
              <div key={stat} style={{ display: 'flex', alignItems: 'center' }}>
                {i > 0 && (
                  <span style={{ fontSize: '32px', color: 'rgba(255,255,255,0.4)', margin: '0 20px' }}>·</span>
                )}
                <span style={{ fontSize: '32px', color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>
                  {stat}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* URL watermark */}
        <div
          style={{
            position: 'absolute',
            bottom: '40px',
            right: '64px',
            fontSize: '22px',
            color: 'rgba(255,255,255,0.35)',
            letterSpacing: '0.05em',
          }}
        >
          interrail-tracker.vercel.app
        </div>
      </div>
    ),
    { ...size },
  )
}
