// Sends a visitor's form (Join the Team, Join the Community, free consultation) to the TEKMEN Revolution
// backend. The database function submit_request() validates everything again and limits floods;
// visitors can only submit, never read. Works without the Supabase SDK (plain REST + public key).
import { backendConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from './portfolio'

export type RequestKind = 'team' | 'community' | 'consultation'
export type RequestPayload = {
  full_name: string; email?: string; phone?: string; topic?: string; message?: string
  preferred_date?: string; preferred_time?: string; level?: string; interests?: string[]; member_id?: string
  /** Honeypot: hidden from people, filled by bots. Must stay empty. */
  company_website?: string
}
export const requestsEnabled = backendConfigured

/** "Email or WhatsApp" in one field → the right column. */
export function splitContact(v: string): { email?: string; phone?: string } {
  const s = v.trim()
  return s.includes('@') ? { email: s } : { phone: s }
}

/** Returns the reference shown to the visitor (e.g. REQ-4F9A2C). Throws an Error with a readable message. */
export async function submitRequest(kind: RequestKind, payload: RequestPayload): Promise<string> {
  if (!backendConfigured) throw new Error('Online sending is not available right now. Please use WhatsApp.')
  const body = { p_kind: kind, payload: { ...payload, language: navigator.language?.slice(0, 10), page: location.pathname } }
  let r: Response
  try {
    r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_request`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Network error: check your connection and try again, or use WhatsApp.')
  }
  const data = await r.json().catch(() => null) as string | { message?: string } | null
  if (!r.ok) {
    const msg = data && typeof data === 'object' ? data.message : null
    // Messages written by submit_request() are meant for visitors; anything else gets a generic text.
    throw new Error(msg && /please|enter|add|choose|valid|too|wait|request/i.test(msg) && msg.length < 160 ? msg : 'Your request could not be sent. Please try again, or use WhatsApp.')
  }
  return typeof data === 'string' ? data : ''
}
