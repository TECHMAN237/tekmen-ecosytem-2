import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY, backendConfigured } from '../lib/portfolio'
import { DEMO, DEMO_KEY, DEMO_URL, installDemo } from './demo'

// Local preview without Supabase: a fake in-memory backend (dev server only, never in production builds).
if (DEMO) installDemo()

export const SB_URL = DEMO ? DEMO_URL : SUPABASE_URL
export const SB_KEY = DEMO ? DEMO_KEY : SUPABASE_ANON_KEY

// Only the public anon key is used in the browser. Every write is authorised by Row Level Security.
export const supabase: SupabaseClient | null = backendConfigured || DEMO
  ? createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: DEMO ? 'tekmen-admin-demo-auth' : 'tekmen-admin-auth' } })
  : null

export function sb(): SupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}
