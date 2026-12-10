import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { FeedbackProvider, Spinner, Button, Alert } from './ui'
import { loadTaxonomy, getServerStatus, countNewRequests, getEntryType, friendlyError, type Category, type Division, type EntryType, type RequestKind, type ServerStatus } from './api'
import { AdminContext } from './context'
import AdminLayout from './Layout'
import { LoginPage, SetPasswordPage } from './pages/Login'
import Overview from './pages/Overview'
import ProjectsPage from './pages/Projects'
import BranchPortfolio from './pages/BranchPortfolio'
import RequestsPage from './pages/Requests'
import ProjectEditor from './editor/ProjectEditor'
import { EntryPage } from './editor/EntryForm'
import MediaLibrary from './pages/MediaLibrary'
import AiAssistantPage from './pages/AiAssistant'
import SettingsPage from './pages/Settings'
import AccountPage from './pages/Account'
import { ENTRY } from './types'

// --------------------------------------------------------------- shared admin state ----
function AdminData({ session, children }: { session: Session; children: ReactNode }) {
  const [tax, setTax] = useState<{ divisions: Division[]; categories: Category[] } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [server, setServer] = useState<ServerStatus | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [newRequests, setNewRequests] = useState<Record<RequestKind, number> | null>(null)
  const reloadTaxonomy = useCallback(async () => { setTax(await loadTaxonomy()) }, [])
  const refreshRequests = useCallback(() => { countNewRequests().then(setNewRequests).catch(() => setNewRequests(null)) }, [])
  useEffect(() => {
    reloadTaxonomy().catch(e => setErr(e?.message?.includes('relation') || e?.code === '42P01' ? 'The database tables are missing. Run the SQL migrations in supabase/migrations first.' : String(e?.message ?? e)))
    getServerStatus().then(setServer).catch(e => setServerError(e.message))
    refreshRequests()
    // New visitor requests show up without reloading the page.
    const t = setInterval(() => { if (document.visibilityState === 'visible') refreshRequests() }, 60_000)
    return () => clearInterval(t)
  }, [reloadTaxonomy, refreshRequests])
  if (err) return <div className="mx-auto max-w-lg p-8"><Alert tone="error">{err}</Alert></div>
  if (!tax) return <Spinner label="Loading dashboard…" />
  return <AdminContext.Provider value={{ session, email: session.user.email ?? '', ...tax, reloadTaxonomy, server, serverError, newRequests, refreshRequests }}>{children}</AdminContext.Provider>
}

/** /admin/project/:id opens the editor that fits the entry: the full case-study editor for projects,
 *  the short type-specific form for everything else. */
function EntryRoute() {
  const { id = '' } = useParams()
  const [type, setType] = useState<EntryType | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { setType(null); getEntryType(id).then(setType).catch(e => setErr(friendlyError(e))) }, [id])
  if (err) return <Alert tone="error">{err}</Alert>
  if (!type) return <Spinner label="Loading…" />
  return type === 'product' ? <ProjectEditor key={id} /> : <EntryPage key={id} id={id} />
}
function NewEntryRoute() {
  const { type = '' } = useParams()
  if (type === 'product') return <ProjectEditor />
  if (!(type in ENTRY)) return <Navigate to="/admin" replace />
  return <EntryPage key={type} type={type as EntryType} />
}
function LegacyDivisionRedirect() {
  const { division = '' } = useParams()
  return <Navigate to={`/admin/portfolio/${division}`} replace />
}

// ------------------------------------------------------------------------ gate ----
type AuthState = { status: 'loading' } | { status: 'signed-out' } | { status: 'recovery'; session: Session } | { status: 'checking'; session: Session } | { status: 'not-admin'; session: Session } | { status: 'admin'; session: Session } | { status: 'error'; message: string }

function Gate() {
  const [s, setS] = useState<AuthState>({ status: 'loading' })
  const location = useLocation()

  useEffect(() => {
    const sb = supabase!
    const check = async (session: Session | null) => {
      if (!session) return setS({ status: 'signed-out' })
      setS(prev => prev.status === 'admin' && prev.session.user.id === session.user.id ? { status: 'admin', session } : { status: 'checking', session })
      const { data, error } = await sb.rpc('is_admin')
      if (error) return setS({ status: 'error', message: error.code === 'PGRST202' || /is_admin/.test(error.message) ? 'The is_admin() function is missing. Run the SQL migration in supabase/migrations.' : error.message })
      setS({ status: data === true ? 'admin' : 'not-admin', session })
    }
    sb.auth.getSession().then(({ data }) => check(data.session))
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) return setS({ status: 'recovery', session })
      if (event === 'SIGNED_OUT') return setS({ status: 'signed-out' })
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') check(session)
      if (event === 'TOKEN_REFRESHED' && session) setS(prev => 'session' in prev && prev.status === 'admin' ? { status: 'admin', session } : prev)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (s.status === 'loading' || s.status === 'checking') return <div className="grid min-h-screen place-items-center bg-[#F6F7FB]"><Spinner label="Checking your session…" /></div>
  if (s.status === 'error') return <div className="mx-auto max-w-lg p-8"><Alert tone="error">{s.message}</Alert></div>
  if (s.status === 'recovery') return <SetPasswordPage onDone={() => window.location.replace('/admin')} />
  if (s.status === 'signed-out') return location.pathname === '/admin/login' ? <LoginPage /> : <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />
  if (s.status === 'not-admin') return <div className="grid min-h-screen place-items-center bg-[#F6F7FB] p-6"><div className="max-w-md rounded-2xl bg-white p-8 shadow-sm">
    <h1 className="text-xl font-extrabold text-navy">No administrator access</h1>
    <p className="mt-2 text-sm text-slate-600">You are signed in as <strong>{s.session.user.email}</strong>, but this account is not in the <code>admin_users</code> table. Ask the site owner to grant access (see the setup guide).</p>
    <Button className="mt-6" variant="primary" onClick={() => supabase!.auth.signOut()}>Sign out</Button>
  </div></div>
  if (location.pathname === '/admin/login') return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/admin'} replace />

  return <AdminData session={s.session}><AdminLayout><Routes>
    <Route path="/admin" element={<Overview />} />
    <Route path="/admin/requests" element={<RequestsPage />} />
    <Route path="/admin/portfolio/:division" element={<BranchPortfolio />} />
    <Route path="/admin/projects" element={<ProjectsPage />} />
    <Route path="/admin/projects/:division" element={<LegacyDivisionRedirect />} />
    <Route path="/admin/new/:type" element={<NewEntryRoute />} />
    <Route path="/admin/project/new" element={<ProjectEditor />} />
    <Route path="/admin/project/:id" element={<EntryRoute />} />
    <Route path="/admin/media" element={<MediaLibrary />} />
    <Route path="/admin/ai" element={<AiAssistantPage />} />
    <Route path="/admin/settings" element={<SettingsPage />} />
    <Route path="/admin/account" element={<AccountPage />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes></AdminLayout></AdminData>
}

function SetupRequired() {
  return <div className="grid min-h-screen place-items-center bg-[#F6F7FB] p-6"><div className="max-w-xl rounded-2xl bg-white p-8 shadow-sm">
    <img src="/img/logo.png" alt="" className="h-10 w-10 rounded-lg" />
    <h1 className="mt-4 text-xl font-extrabold text-navy">Dashboard setup required</h1>
    <p className="mt-2 text-sm text-slate-600">The admin dashboard needs a Supabase project. Add these variables to <code>.env.local</code> (or your Vercel project) and restart:</p>
    <pre className="mt-4 overflow-x-auto rounded-xl bg-navy p-4 text-xs text-white">VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co{'\n'}VITE_SUPABASE_ANON_KEY=your-anon-public-key</pre>
    <p className="mt-4 text-sm text-slate-600">Full instructions: <code>ADMIN_SETUP.md</code> in the project root.</p>
  </div></div>
}

export default function AdminApp() {
  useEffect(() => {
    document.title = 'Admin — TEKMEN Revolution'
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m)
    return () => m.remove()
  }, [])
  if (!supabase) return <SetupRequired />
  return <FeedbackProvider><Gate /></FeedbackProvider>
}
