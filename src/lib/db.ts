import { neon, type NeonQueryFunction } from '@neondatabase/serverless'
import { unstable_cache } from 'next/cache'

let _client: NeonQueryFunction<false, false> | null = null

function getClient() {
  if (!_client) {
    if (!process.env.POSTGRES_URL) throw new Error('POSTGRES_URL is not set')
    _client = neon(process.env.POSTGRES_URL, {
      fetchOptions: { cache: 'no-store' },
    })
  }
  return _client
}

export const sql = ((strings: TemplateStringsArray, ...values: unknown[]) =>
  getClient()(strings, ...values)) as NeonQueryFunction<false, false>

export interface CheckIn {
  id: number
  lat: number
  lng: number
  place_name: string | null
  note: string | null
  country: string | null
  created_at: string
}

export interface GuestbookEntry {
  id: number
  check_in_id: number | null
  name: string | null
  message: string | null
  emoji: string | null
  created_at: string
}

export interface Photo {
  id: number
  blob_url: string
  lat: number
  lng: number
  caption: string | null
  // Undefined until the `featured` column migration has been run.
  featured?: boolean
  created_at: string
}

// Cached reads for the public page and OG image. With the trip over the
// data only changes when it's edited, so entries never expire on a timer:
// every mutation calls revalidateTag(...) to refresh them.
// The driver returns timestamptz columns as Date objects, but the types (and
// the client code) treat created_at as an ISO string. Normalise here, so a
// freshly-queried result and one read back from the JSON data cache look the
// same — string methods on a Date crashed the replay.
function withIsoDates<T extends { created_at: unknown }>(rows: Record<string, unknown>[]): T[] {
  return rows.map((r) => ({
    ...r,
    created_at: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  })) as T[]
}

export const getCheckIns = unstable_cache(
  async () => withIsoDates<CheckIn>(await sql`SELECT * FROM check_ins ORDER BY created_at ASC`),
  ['check-ins'],
  { tags: ['check-ins'], revalidate: false }
)

export const getPhotos = unstable_cache(
  async () => withIsoDates<Photo>(await sql`SELECT * FROM photos ORDER BY created_at DESC`),
  ['photos'],
  { tags: ['photos'], revalidate: false }
)
