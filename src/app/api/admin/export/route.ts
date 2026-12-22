import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { dbErrorResponse } from '@/lib/api-error'

export const dynamic = 'force-dynamic'

// Full JSON dump of the trip — check-ins, photos (with their Tigris URLs)
// and guestbook — for off-site backups. The photo files themselves are
// backed up separately by syncing the Tigris bucket.
export async function GET(req: NextRequest) {
  const authError = await requireAuth(req)
  if (authError) return authError

  try {
    const [checkIns, photos, guestbook] = await Promise.all([
      sql`SELECT * FROM check_ins ORDER BY created_at ASC`,
      sql`SELECT * FROM photos ORDER BY created_at ASC`,
      sql`SELECT * FROM guestbook ORDER BY created_at ASC`,
    ])
    const date = new Date().toISOString().slice(0, 10)
    return NextResponse.json(
      { exported_at: new Date().toISOString(), check_ins: checkIns, photos, guestbook },
      { headers: { 'Content-Disposition': `attachment; filename="interrail-trip-${date}.json"` } }
    )
  } catch {
    return dbErrorResponse()
  }
}
