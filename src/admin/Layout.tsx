import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, Palette, Cpu, Trophy, Users, Images, Sparkles, Settings, UserCircle, Menu, X, ChevronsLeft, ChevronsRight, Search, Bell, Plus, LogOut, ExternalLink, ChevronRight } from 'lucide-react'
import { supabase } from './supabase'
import { useAdmin } from './context'
import { loadActivity, type Activity } from './api'
import { timeAgo } from './ui'
import { DEMO } from './demo'

export const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', label: 'Portfolio Manager', icon: FolderKanban, end: true },
  { to: '/admin/projects/agency', label: 'Agency Portfolio', icon: Palette },
  { to: '/admin/projects/innovation', label: 'Innovation Solutions', icon: Cpu },
  { to: '/admin/projects/team', label: 'Team & Competitions', icon: Trophy },
  { to: '/admin/projects/community', label: 'Community Content', icon: Users },
  { to: '/admin/media', label: 'Media Library', icon: Images },
  { to: '/admin/ai', label: 'AI Content Assistant', icon: Sparkles },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
  { to: '/admin/account', label: 'Account Settings', icon: UserCircle },
]
// Overview + Portfolio Manager | the four pillars | media + AI | settings
const GROUPS = [[0, 2], [2, 6], [6, 8], [8, 10]] as const

function crumbs(pathname: string): { label: string; to?: string }[] {
  const out: { label: string; to?: string }[] = [{ label: 'Dashboard', to: '/admin' }]
  const hit = [...NAV].sort((a, b) => b.to.length - a.to.length).find(n => pathname === n.to || pathname.startsWith(n.to + '/'))
  if (pathname.startsWith('/admin/project/')) out.push({ label: 'Portfolio Manager', to: '/admin/projects' }, { label: pathname.endsWith('/new') ? 'New project' : 'Edit project' })
  else if (hit && hit.to !== '/admin') out.push({ label: hit.label })
  return out
}

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { email } = useAdmin()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = useState(() => read('tekmen-admin-collapsed') === '1')
  const [q, setQ] = useState('')
  useEffect(() => setMobile(false), [pathname])
  useEffect(() => write('tekmen-admin-collapsed', collapsed ? '1' : '0'), [collapsed])

  const sidebar = (isMobile: boolean) => {
    const mini = collapsed && !isMobile
    return <div className="flex h-full flex-col bg-[#0c1124] text-white">
      <div className={`flex h-16 items-center gap-2.5 px-4 ${mini ? 'justify-center' : ''}`}>
        <img src="/img/logo.png" alt="" className="h-9 w-9 shrink-0 rounded-lg" />
        {!mini && <div className="leading-tight"><p className="text-sm font-extrabold tracking-wide">TEKMEN</p><p className="text-[11px] text-white/50">Ecosystem CMS</p></div>}
        {isMobile && <button className="ml-auto rounded-lg p-2 hover:bg-white/10" onClick={() => setMobile(false)} aria-label="Close menu"><X size={18} /></button>}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {GROUPS.map(([a, b], gi) => <div key={gi} className={gi ? 'mt-4 border-t border-white/5 pt-4' : 'mt-2'}>
          {NAV.slice(a, b).map(n => <NavLink key={n.to} to={n.to} end={n.end} title={mini ? n.label : undefined}
            className={({ isActive }) => `group mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${mini ? 'justify-center' : ''} ${isActive ? 'bg-gradient-to-r from-royal/90 to-violet/80 text-white shadow-lg shadow-royal/20' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
            <n.icon size={18} className="shrink-0" />{!mini && <span className="truncate">{n.label}</span>}
          </NavLink>)}
        </div>)}
      </nav>
      {!isMobile && <button onClick={() => setCollapsed(c => !c)} className="m-3 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white/50 hover:bg-white/5 hover:text-white" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} />Collapse</>}</button>}
    </div>
  }

  return <div className="min-h-screen bg-[#F6F7FB]">
    <aside className={`fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-[76px]' : 'w-64'}`}>{sidebar(false)}</aside>
    {mobile && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-navy/50" onClick={() => setMobile(false)} /><aside className="absolute inset-y-0 left-0 w-72 shadow-2xl">{sidebar(true)}</aside></div>}

    <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
      {DEMO && <div className="bg-gradient-to-r from-violet to-royal px-4 py-1.5 text-center text-xs font-semibold text-white">
        Demo mode (local preview): sample data in memory, nothing is saved, AI text is simulated. Reloading resets everything.
      </div>}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button className="rounded-lg p-2 text-navy hover:bg-slate-100 lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu size={20} /></button>
          <form className="relative hidden max-w-sm flex-1 md:block" role="search" onSubmit={e => { e.preventDefault(); navigate(`/admin/projects?q=${encodeURIComponent(q.trim())}`) }}>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects…" aria-label="Search projects"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-royal focus:bg-white focus:ring-4 focus:ring-royal/10" />
          </form>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link to="/admin/project/new" className="hidden items-center gap-1.5 rounded-xl grad-btn px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-royal/30 hover:brightness-110 sm:inline-flex"><Plus size={16} />Add New Project</Link>
            <Link to="/admin/project/new" className="grid h-9 w-9 place-items-center rounded-xl grad-btn text-white sm:hidden" aria-label="Add new project"><Plus size={18} /></Link>
            <Notifications />
            <ProfileMenu email={email} />
          </div>
        </div>
      </header>
      <div className="px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-slate-500">
          {crumbs(pathname).map((c, i, arr) => <span key={i} className="inline-flex items-center gap-1">
            {c.to && i < arr.length - 1 ? <Link to={c.to} className="hover:text-royal">{c.label}</Link> : <span className="font-semibold text-navy">{c.label}</span>}
            {i < arr.length - 1 && <ChevronRight size={12} />}
          </span>)}
        </nav>
        <div className="mx-auto max-w-7xl">{children}</div>
      </div>
    </div>
  </div>
}

function useOutside(ref: React.RefObject<HTMLElement | null>, onOut: () => void) {
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOut() }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onOut() }
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k) }
  }, [ref, onOut])
}

const ACTION_LABEL: Record<string, string> = { created: 'Created', updated: 'Updated', published: 'Published', unpublished: 'Unpublished', deleted: 'Deleted', uploaded: 'Uploaded' }
export const describeActivity = (a: Activity) => `${ACTION_LABEL[a.action] ?? a.action} ${a.entity_type === 'media' ? 'file' : 'project'}`

function Notifications() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Activity[] | null>(null)
  const [seen, setSeen] = useState(() => read('tekmen-admin-seen') ?? '')
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  const { pathname } = useLocation()
  useEffect(() => { loadActivity(10).then(setItems).catch(() => setItems([])) }, [pathname])
  const unread = (items ?? []).filter(a => a.created_at > seen).length
  const toggle = () => {
    setOpen(o => !o)
    if (!open && items?.[0]) { setSeen(items[0].created_at); write('tekmen-admin-seen', items[0].created_at) }
  }
  return <div ref={ref} className="relative">
    <button onClick={toggle} className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-600 hover:bg-slate-100" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} aria-expanded={open}>
      <Bell size={18} />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-violet px-1 text-[10px] font-bold text-white">{unread}</span>}
    </button>
    {open && <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-navy">Recent activity</p>
      <ul className="max-h-80 overflow-y-auto">
        {items === null ? <li className="p-4 text-sm text-slate-500">Loading…</li> : items.length === 0 ? <li className="p-4 text-sm text-slate-500">No activity yet.</li> :
          items.map(a => <li key={a.id} className="border-b border-slate-50 px-4 py-2.5 text-sm last:border-0">
            {a.entity_type === 'project' && a.entity_id && a.action !== 'deleted'
              ? <Link to={`/admin/project/${a.entity_id}`} onClick={() => setOpen(false)} className="block hover:text-royal"><span className="font-semibold">{describeActivity(a)}</span> · {a.summary}</Link>
              : <span><span className="font-semibold">{describeActivity(a)}</span> · <span className="break-all">{a.summary}</span></span>}
            <span className="block text-xs text-slate-400">{timeAgo(a.created_at)}</span>
          </li>)}
      </ul>
    </div>}
  </div>
}

function ProfileMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  return <div ref={ref} className="relative">
    <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Account menu" className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-royal to-violet text-sm font-bold uppercase text-white">{email.charAt(0) || 'A'}</button>
    {open && <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl">
      <p className="px-4 py-3 text-xs text-slate-500">Signed in as<br /><span className="break-all text-sm font-semibold text-navy">{email}</span></p>
      <Link to="/admin/account" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50"><UserCircle size={16} />Account settings</Link>
      <a href="/portfolio" target="_blank" rel="noopener" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50"><ExternalLink size={16} />View public portfolio</a>
      <button onClick={() => supabase!.auth.signOut()} className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />Sign out</button>
    </div>}
  </div>
}
