import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, Palette, Cpu, Trophy, Users, Images, Sparkles, Settings, UserCircle, Menu, X, ChevronsLeft, ChevronsRight, Search, Bell, Plus, LogOut, ExternalLink, ChevronRight, Inbox } from 'lucide-react'
import { supabase } from './supabase'
import { useAdmin } from './context'
import { loadActivity, type Activity, type EntryType } from './api'
import { timeAgo } from './ui'
import { DEMO } from './demo'
import { ENTRY, REQUEST_KIND, BRANCH } from './types'

export const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/requests', label: 'Requests', icon: Inbox, badge: true },
  { to: '/admin/portfolio/agency', label: 'Agency', icon: Palette },
  { to: '/admin/portfolio/innovation', label: 'Innovation Solutions', icon: Cpu },
  { to: '/admin/portfolio/team', label: 'Team', icon: Trophy },
  { to: '/admin/portfolio/community', label: 'Community', icon: Users },
  { to: '/admin/projects', label: 'All entries', icon: FolderKanban, end: true },
  { to: '/admin/media', label: 'Media Library', icon: Images },
  { to: '/admin/ai', label: 'AI Content Assistant', icon: Sparkles },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
  { to: '/admin/account', label: 'Account Settings', icon: UserCircle },
]
// Overview + inbox | the four branches' portfolios | library + AI | settings
const GROUPS: { range: [number, number]; title?: string }[] = [{ range: [0, 2] }, { range: [2, 7], title: 'Portfolio' }, { range: [7, 9], title: 'Tools' }, { range: [9, 11], title: 'Settings' }]

function crumbs(pathname: string): { label: string; to?: string }[] {
  const out: { label: string; to?: string }[] = [{ label: 'Dashboard', to: '/admin' }]
  const hit = [...NAV].sort((a, b) => b.to.length - a.to.length).find(n => pathname === n.to || pathname.startsWith(n.to + '/'))
  const newType = pathname.match(/^\/admin\/new\/([a-z]+)/)?.[1] as EntryType | undefined
  if (newType && ENTRY[newType]) out.push({ label: BRANCH[ENTRY[newType].division].title.replace('TEKMEN ', ''), to: `/admin/portfolio/${ENTRY[newType].division}` }, { label: ENTRY[newType].add })
  else if (pathname.startsWith('/admin/project/')) out.push({ label: 'All entries', to: '/admin/projects' }, { label: pathname.endsWith('/new') ? 'New entry' : 'Edit entry' })
  else if (hit && hit.to !== '/admin') out.push({ label: hit.label })
  return out
}

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { email, newRequests } = useAdmin()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = useState(() => read('tekmen-admin-collapsed') === '1')
  const [q, setQ] = useState('')
  useEffect(() => setMobile(false), [pathname])
  useEffect(() => write('tekmen-admin-collapsed', collapsed ? '1' : '0'), [collapsed])
  const pending = newRequests ? newRequests.consultation + newRequests.team + newRequests.community : 0

  const sidebar = (isMobile: boolean) => {
    const mini = collapsed && !isMobile
    return <div className="relative flex h-full flex-col overflow-hidden bg-[#0a0f22] text-white">
      <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-royal/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-violet/15 blur-3xl" aria-hidden />
      <div className={`relative flex h-16 items-center gap-2.5 px-4 ${mini ? 'justify-center' : ''}`}>
        <img src="/img/logo.png" alt="" className="h-9 w-9 shrink-0 rounded-xl ring-1 ring-white/10" />
        {!mini && <div className="leading-tight"><p className="text-sm font-extrabold tracking-wide">TEKMEN Revolution</p><p className="text-[11px] text-white/45">Admin dashboard</p></div>}
        {isMobile && <button className="ml-auto rounded-lg p-2 hover:bg-white/10" onClick={() => setMobile(false)} aria-label="Close menu"><X size={18} /></button>}
      </div>
      <nav className="relative flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {GROUPS.map(({ range: [a, b], title }, gi) => <div key={gi} className={gi ? 'mt-5' : 'mt-2'}>
          {title && !mini && <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/30">{title}</p>}
          {title && mini && <div className="mx-auto mb-2 h-px w-8 bg-white/10" />}
          {NAV.slice(a, b).map(n => <NavLink key={n.to} to={n.to} end={n.end} title={mini ? n.label : undefined}
            className={({ isActive }) => `group relative mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${mini ? 'justify-center' : ''} ${isActive ? 'bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]' : 'text-white/60 hover:bg-white/[0.04] hover:text-white'}`}>
            {({ isActive }) => <>
              {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-gradient-to-b from-royal to-violet" aria-hidden />}
              <n.icon size={18} className={`shrink-0 ${isActive ? 'text-[#8aa4ff]' : ''}`} />{!mini && <span className="truncate">{n.label}</span>}
              {'badge' in n && pending > 0 && (mini
                ? <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-violet ring-2 ring-[#0a0f22]" />
                : <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-r from-royal to-violet px-1.5 text-[10.5px] font-bold">{pending}</span>)}
            </>}
          </NavLink>)}
        </div>)}
      </nav>
      {!mini && <a href="/" target="_blank" rel="noopener" className="relative mx-3 mb-1 flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-semibold text-white/60 hover:bg-white/5 hover:text-white"><ExternalLink size={14} />Open the website</a>}
      {!isMobile && <button onClick={() => setCollapsed(c => !c)} className="relative m-3 mt-1 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white/45 hover:bg-white/5 hover:text-white" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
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
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search the portfolio…" aria-label="Search the portfolio"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-royal focus:bg-white focus:ring-4 focus:ring-royal/10" />
          </form>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <AddMenu />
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

const ACTION_LABEL: Record<string, string> = { created: 'Created', updated: 'Updated', published: 'Published', unpublished: 'Unpublished', deleted: 'Deleted', uploaded: 'Uploaded', imported: 'Imported' }
export const describeActivity = (a: Activity) => {
  if (a.entity_type === 'request') {
    const kind = (a.details as { kind?: keyof typeof REQUEST_KIND } | null)?.kind
    return `New ${kind && REQUEST_KIND[kind] ? REQUEST_KIND[kind].label.toLowerCase() : 'request'}`
  }
  if (a.action === 'imported') return 'Portfolio imported'
  return `${ACTION_LABEL[a.action] ?? a.action} ${a.entity_type === 'media' ? 'file' : 'entry'}`
}
export const activityHref = (a: Activity) => a.entity_type === 'request' && a.entity_id ? `/admin/requests?id=${a.entity_id}`
  : a.entity_type === 'project' && a.entity_id && a.action !== 'deleted' ? `/admin/project/${a.entity_id}` : null

/** "+ Add" menu: one entry per kind of content, grouped by branch. */
function AddMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  const groups: { title: string; types: EntryType[] }[] = [
    { title: 'TEKMEN Revolution Agency', types: ['visual', 'video', 'website'] },
    { title: 'TEKMEN Innovation Solutions', types: ['product'] },
    { title: 'TEKMEN Revolution Team', types: ['competition'] },
    { title: 'TEKMEN Revolution Community', types: ['activity'] },
  ]
  return <div ref={ref} className="relative">
    <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" className="inline-flex h-9 items-center gap-1.5 rounded-xl grad-btn px-3 text-sm font-semibold text-white shadow-sm shadow-royal/30 hover:brightness-110 sm:px-3.5">
      <Plus size={17} /><span className="hidden sm:inline">Add</span>
    </button>
    {open && <div role="menu" className="pop absolute right-0 mt-2 w-[min(92vw,22rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-navy/10">
      {groups.map(g => <div key={g.title} className="py-1">
        <p className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-400">{g.title}</p>
        {g.types.map(t => { const m = ENTRY[t]; return <Link key={t} role="menuitem" to={t === 'visual' ? '/admin/portfolio/agency?tab=visual&upload=1' : `/admin/new/${t}`} onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-slate-50">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${m.accent}, #101A39)` }}><m.icon size={17} /></span>
          <span className="min-w-0"><span className="block text-sm font-semibold text-navy">{m.add}</span><span className="block truncate text-xs text-slate-500">{m.hint}</span></span>
        </Link> })}
      </div>)}
    </div>}
  </div>
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Activity[] | null>(null)
  const [seen, setSeen] = useState(() => read('tekmen-admin-seen') ?? '')
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  const { pathname } = useLocation()
  const { newRequests } = useAdmin()
  useEffect(() => { loadActivity(10).then(setItems).catch(() => setItems([])) }, [pathname, newRequests])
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
            {activityHref(a)
              ? <Link to={activityHref(a)!} onClick={() => setOpen(false)} className="block hover:text-royal"><span className={`font-semibold ${a.entity_type === 'request' ? 'text-violet' : ''}`}>{describeActivity(a)}</span> · {a.summary}</Link>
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
