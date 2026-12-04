// Every /api endpoint is admin-only. The caller sends its Supabase session token; we ask Supabase
// (PostgREST validates the JWT signature) whether that user is in public.admin_users.
// No service-role key is used anywhere.
import { env, HttpError, type Req } from './http.js'

export function supabaseConfig() {
  const url = env('SUPABASE_URL') ?? env('VITE_SUPABASE_URL')
  const anonKey = env('SUPABASE_ANON_KEY') ?? env('VITE_SUPABASE_ANON_KEY')
  if (!url || !anonKey) throw new HttpError(503, 'Supabase is not configured on the server (SUPABASE_URL / SUPABASE_ANON_KEY).', 'not_configured')
  return { url: url.replace(/\/+$/, ''), anonKey }
}

export type AdminContext = { token: string }

export async function requireAdmin(req: Req): Promise<AdminContext> {
  // Local demo preview only: set by the Vite dev server when no Supabase variables exist.
  // Never set on Vercel (VERCEL=1 there) or in production builds.
  if (process.env.TEKMEN_DEV_DEMO === '1' && !process.env.VERCEL && process.env.NODE_ENV !== 'production') return { token: 'demo' }
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) throw new HttpError(401, 'Sign in required')
  const { url, anonKey } = supabaseConfig()
  let r: Response
  try {
    r = await fetch(`${url}/rest/v1/rpc/is_admin`, {
      method: 'POST',
      headers: { apikey: anonKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw new HttpError(503, 'Could not reach Supabase to verify your session')
  }
  if (r.status === 401) throw new HttpError(401, 'Session expired. Please sign in again.')
  if (!r.ok) throw new HttpError(502, 'Could not verify administrator access')
  if ((await r.json()) !== true) throw new HttpError(403, 'Administrator access required')
  return { token }
}

/** Inserts a row with the caller's own JWT, so RLS applies exactly as it would in the browser. */
export async function insertAsUser(ctx: AdminContext, table: string, row: Record<string, unknown>) {
  const { url, anonKey } = supabaseConfig()
  try {
    await fetch(`${url}/rest/v1/${table}`, {
      method: 'POST',
      headers: { apikey: anonKey, Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(8000),
    })
  } catch (e) {
    console.warn('[api] could not record', table, e) // history is best-effort; never fail the request for it
  }
}
