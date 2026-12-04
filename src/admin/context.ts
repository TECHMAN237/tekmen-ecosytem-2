import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Category, Division, ServerStatus } from './api'

export type AdminCtx = {
  session: Session; email: string
  divisions: Division[]; categories: Category[]; reloadTaxonomy: () => Promise<void>
  server: ServerStatus | null; serverError: string | null
}
export const AdminContext = createContext<AdminCtx | null>(null)
export function useAdmin() {
  const c = useContext(AdminContext)
  if (!c) throw new Error('useAdmin must be used inside the admin dashboard')
  return c
}
