import { Route, Globe2, CalendarDays, MapPin, Camera } from 'lucide-react'
import type { TripSummary } from '@/lib/trip'

export function StatsBanner({ summary }: { summary: TripSummary }) {
  if (summary.stops === 0) return null

  const items = [
    { icon: Route, label: 'km', value: summary.distanceKm.toLocaleString('en-GB') },
    ...(summary.countries.length > 0
      ? [{
          icon: Globe2,
          label: summary.countries.length === 1 ? 'country' : 'countries',
          value: String(summary.countries.length),
        }]
      : []),
    { icon: CalendarDays, label: summary.days === 1 ? 'day' : 'days', value: String(summary.days) },
    { icon: MapPin, label: summary.stops === 1 ? 'stop' : 'stops', value: String(summary.stops) },
    { icon: Camera, label: summary.photos === 1 ? 'photo' : 'photos', value: String(summary.photos) },
  ]

  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {items.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex items-center gap-1 text-xs text-gray-600">
          <Icon className="h-3.5 w-3.5 text-blue-500" />
          <span className="font-semibold text-gray-900">{value}</span>
          <span className="text-gray-400">{label}</span>
        </div>
      ))}
    </div>
  )
}
