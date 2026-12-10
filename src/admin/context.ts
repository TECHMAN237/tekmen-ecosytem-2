import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Category, Division, RequestKind, ServerStatus } from './api'

export type AdminCtx = {
  session: Session; email: string
  divisions: Division[]; categories: Category[]; reloadTaxonomy: () => Promise<void>
  server: ServerStatus | null; serverError: string | null
  /** New (unhandled) visitor requests per kind; null until loaded or if the table is missing. */
  newRequests: Record<RequestKind, number> | null; refreshRequests: () => void
}
export const AdminContext = createContext<AdminCtx | null>(null)
export function useAdmin() {
  const c = useContext(AdminContext)
  if (!c) throw new Error('useAdmin must be used inside the admin dashboard')
  return c
}
