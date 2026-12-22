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

export function formatDateRange(start: string, end: string, withYear = true) {
  const sameYear = dayKey(start).slice(0, 4) === dayKey(end).slice(0, 4)
  const from = formatDay(start, sameYear ? {} : { year: 'numeric' })
  const to = formatDay(end, withYear || !sameYear ? { year: 'numeric' } : {})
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

// Day number within the trip (Day 1 = the first check-in's calendar day).
export function tripDay(dateStr: string, startDate: string) {
  const d = new Date(dayKey(dateStr)).getTime()
  const s = new Date(dayKey(startDate)).getTime()
  return Math.round((d - s) / 86_400_000) + 1
}

export interface CountryLeg {
  country: string | null
  stops: CheckIn[]
}

// Consecutive stops in the same country form one leg, so a country visited
// twice (e.g. back through Austria) shows up as two legs, in trip order.
export function groupIntoLegs(checkIns: CheckIn[]): CountryLeg[] {
  const legs: CountryLeg[] = []
  for (const c of checkIns) {
    const last = legs.at(-1)
    if (last && last.country === c.country) last.stops.push(c)
    else legs.push({ country: c.country, stops: [c] })
  }
  return legs
}

// Mapbox reverse geocoding returns English country names; map the ones an
// Interrail pass can reach to ISO codes so we can show a flag.
const COUNTRY_CODES: Record<string, string> = {
  Albania: 'AL', Austria: 'AT', Belgium: 'BE', 'Bosnia and Herzegovina': 'BA',
  Bulgaria: 'BG', Croatia: 'HR', Czechia: 'CZ', 'Czech Republic': 'CZ',
  Denmark: 'DK', Estonia: 'EE', Finland: 'FI', France: 'FR', Germany: 'DE',
  Greece: 'GR', Hungary: 'HU', Ireland: 'IE', Italy: 'IT', Kosovo: 'XK',
  Latvia: 'LV', Liechtenstein: 'LI', Lithuania: 'LT', Luxembourg: 'LU',
  Montenegro: 'ME', Netherlands: 'NL', 'North Macedonia': 'MK', Norway: 'NO',
  Poland: 'PL', Portugal: 'PT', Romania: 'RO', Serbia: 'RS', Slovakia: 'SK',
  Slovenia: 'SI', Spain: 'ES', Sweden: 'SE', Switzerland: 'CH', Turkey: 'TR',
  Türkiye: 'TR', 'United Kingdom': 'GB', Monaco: 'MC', 'San Marino': 'SM',
  'Vatican City': 'VA', Andorra: 'AD', Moldova: 'MD', Ukraine: 'UA',
}

export function countryFlag(country: string | null) {
  const code = country ? COUNTRY_CODES[country] : undefined
  if (!code || code === 'XK') return '🌍'
  return String.fromCodePoint(0x1f1e6 + code.charCodeAt(0) - 65, 0x1f1e6 + code.charCodeAt(1) - 65)
}
