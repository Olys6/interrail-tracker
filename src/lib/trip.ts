import { haversineKm } from './geo'
import type { CheckIn, Photo } from './db'

// The trip is over: the site is now a record of it, not a live tracker.
// Flip back to false if this app is ever reused for a new trip.
export const TRIP_COMPLETE = true

// Dates are shown in a European timezone so a check-in made late in the
// evening doesn't land on the next day for a visitor elsewhere.
const TZ = 'Europe/Paris'

export function formatDay(dateStr: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: TZ,
    ...opts,
  })
}

// Calendar day key (YYYY-MM-DD) in the trip timezone, for grouping.
export function dayKey(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-CA', { timeZone: TZ })
}

export function formatDateRange(start: string, end: string) {
  const sameYear = dayKey(start).slice(0, 4) === dayKey(end).slice(0, 4)
  const from = formatDay(start, sameYear ? {} : { year: 'numeric' })
  const to = formatDay(end, { year: 'numeric' })
  return dayKey(start) === dayKey(end) ? to : `${from} – ${to}`
}

export interface TripSummary {
  distanceKm: number
  countries: string[]
  days: number
  stops: number
  photos: number
  startDate: string | null
  endDate: string | null
  dateRange: string | null
}

export function summarizeTrip(checkIns: CheckIn[], photos: Pick<Photo, 'id'>[]): TripSummary {
  let distanceKm = 0
  for (let i = 1; i < checkIns.length; i++) {
    const a = checkIns[i - 1]
    const b = checkIns[i]
    distanceKm += haversineKm(a.lat, a.lng, b.lat, b.lng)
  }

  // Countries in the order they were first visited.
  const countries: string[] = []
  for (const c of checkIns) {
    if (c.country && !countries.includes(c.country)) countries.push(c.country)
  }

  const startDate = checkIns[0]?.created_at ?? null
  const endDate = checkIns.at(-1)?.created_at ?? null
  let days = 0
  if (startDate && endDate) {
    const first = new Date(dayKey(startDate)).getTime()
    const last = new Date(dayKey(endDate)).getTime()
    days = Math.round((last - first) / 86_400_000) + 1
  }

  return {
    distanceKm: Math.round(distanceKm),
    countries,
    days,
    stops: checkIns.length,
    photos: photos.length,
    startDate,
    endDate,
    dateRange: startDate && endDate ? formatDateRange(startDate, endDate) : null,
  }
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`
}
