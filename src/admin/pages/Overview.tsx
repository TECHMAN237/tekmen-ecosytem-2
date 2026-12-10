import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity as ActivityIcon, ImageOff, Inbox, ArrowRight, Sparkles, Eye, FileEdit, Images } from 'lucide-react'
import { useAdmin } from '../context'
import { listProjects, listRequests, loadActivity, loadStats, friendlyError, type Activity, type EntryType, type InboundRequest, type ProjectListItem } from '../api'
import { activityHref, describeActivity } from '../Layout'
import { Alert, Card, Skeleton, StatusBadge, timeAgo } from '../ui'
import { videoInfo, type DivisionSlug } from '../../lib/portfolio'
import { BRANCH, ENTRY, REQUEST_KIND, REQUEST_STATUS, TYPES_OF } from '../types'

type Stats = Awaited<ReturnType<typeof loadStats>>

export function Thumb({ p, className = '' }: { p: Pick<ProjectListItem, 'cover' | 'cover_image_url' | 'website_preview' | 'title'> & { video_url?: string | null }; className?: string }) {
  const src = p.cover?.kind === 'image' ? p.cover.url : p.cover_image_url ?? p.website_preview?.image ?? (p.video_url ? videoInfo(p.video_url)?.thumb ?? null : null)
  if (!src && p.cover?.kind === 'video') return <video src={p.cover.url} muted preload="metadata" className={`bg-navy object-cover ${className}`} />
  return src ? <img src={src} alt="" loading="lazy" className={`bg-slate-100 object-cover ${className}`} /> : <div className={`grid place-items-center bg-gradient-to-br from-navy to-[#2a2f6b] text-white/50 ${className}`}><ImageOff size={18} /></div>
}

export default function Overview() {
  const { divisions, email, server, newRequests } = useAdmin()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recent, setRecent] = useState<ProjectListItem[] | null>(null)
  const [requests, setRequests] = useState<InboundRequest[] | null>(null)
  const [activity, setActivity] = useState<Activity[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    loadStats(divisions).then(setStats).catch(e => setErr(friendlyError(e)))
    listProjects({ pageSize: 6 }).then(r => setRecent(r.items)).catch(e => setErr(friendlyError(e)))
    loadActivity(8).then(setActivity).catch(() => setActivity([]))
  }, [divisions])
  useEffect(() => { listRequests({ status: 'open', pageSize: 5 }).then(r => setRequests(r.items)).catch(() => setRequests([])) }, [newRequests])

  const hour = new Date().getHours()
  const totalNew = newRequests ? newRequests.consultation + newRequests.team + newRequests.community : 0
  const quick: EntryType[] = ['visual', 'video', 'website', 'product', 'competition', 'activity']

  return <div className="space-y-6">
    {/* welcome + quick add */}
    <div className="relative overflow-hidden rounded-3xl bg-[#0a0f22] p-6 text-white sm:p-8">
      <div className="dotgrid absolute inset-0 opacity-70" aria-hidden />
      <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet/30 blur-3xl" aria-hidden />
      <div className="absolute -bottom-24 left-1/4 h-60 w-60 rounded-full bg-royal/25 blur-3xl" aria-hidden />
      <div className="relative">
        <p className="text-sm text-white/55">{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, {email.split('@')[0]}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">TEKMEN Revolution dashboard</h1>
        <p className="mt-2 max-w-xl text-sm text-white/60">Publish work for the four branches and answer the people who write to TEKMEN. Everything you publish is live on the website immediately.</p>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {quick.map(t => { const m = ENTRY[t]; return <Link key={t} to={t === 'visual' ? '/admin/portfolio/agency?tab=visual&upload=1' : `/admin/new/${t}`}
            className="group flex items-center gap-2.5 rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/[0.1]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `linear-gradient(135deg, ${m.accent}, #1d2a6b)` }}><m.icon size={17} /></span>
            <span className="min-w-0 text-[13px] font-semibold leading-tight">{m.add}</span>
          </Link> })}
        </div>
      </div>
    </div>

    {err && <Alert tone="error">{err}</Alert>}
    {server && !server.ai.configured && <Alert tone="info">AI writing is not configured. Everything else works; add <code>ANTHROPIC_API_KEY</code> on the server to enable it (see Website Settings).</Alert>}

    {/* requests + key numbers */}
    <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-navy"><Inbox size={17} className="text-royal" />Requests to handle{totalNew > 0 && <span className="rounded-full bg-gradient-to-r from-royal to-violet px-2 py-0.5 text-[11px] font-bold text-white">{totalNew} new</span>}</h2>
          <Link to="/admin/requests" className="text-sm font-semibold text-royal hover:underline">Open inbox</Link>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
          {(['consultation', 'team', 'community'] as const).map(k => { const K = REQUEST_KIND[k]; return <Link key={k} to={`/admin/requests?kind=${k}`} className="px-4 py-3 transition hover:bg-slate-50">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><K.icon size={13} />{K.plural}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-navy">{newRequests ? newRequests[k] : '–'}<span className="ml-1 text-xs font-medium text-slate-400">new</span></p>
          </Link> })}
        </div>
        {requests === null ? <div className="space-y-3 p-5">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
          : requests.length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-500">Nothing waiting. New requests from the website appear here.</p>
          : <ul className="divide-y divide-slate-100">{requests.map(r => { const K = REQUEST_KIND[r.kind]; return <li key={r.id}>
            <Link to={`/admin/requests?id=${r.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${K.accent}, #101A39)` }}><K.icon size={16} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-navy">{r.full_name}</span><span className="block truncate text-xs text-slate-500">{K.label}{r.topic ? ` · ${r.topic}` : ''}</span></span>
              <span className="text-right"><span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${REQUEST_STATUS[r.status].cls}`}>{REQUEST_STATUS[r.status].label}</span><span className="mt-0.5 block text-[11px] text-slate-400">{timeAgo(r.created_at)}</span></span>
            </Link></li> })}</ul>}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Live on the website', value: stats?.published, icon: Eye, to: '/admin/projects?status=published' },
          { label: 'Drafts', value: stats?.drafts, icon: FileEdit, to: '/admin/projects?status=draft' },
          { label: 'Images uploaded', value: stats?.images, icon: Images, to: '/admin/media?kind=image' },
          { label: 'AI assistant', value: null, icon: Sparkles, to: '/admin/ai', text: 'Describe a project by voice' },
        ].map(t => <Link key={t.label} to={t.to} className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-royal/10 to-violet/10 text-royal"><t.icon size={18} /></span>
          {t.value === null ? <p className="mt-3 text-sm font-semibold text-navy">{t.text}</p>
            : t.value === undefined ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-3 text-3xl font-extrabold tabular-nums text-navy">{t.value}</p>}
          <p className="text-xs font-medium text-slate-500 sm:text-sm">{t.label}</p>
        </Link>)}
      </div>
    </div>

    {/* the four branches */}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {(['agency', 'innovation', 'team', 'community'] as DivisionSlug[]).map(d => { const B = BRANCH[d]; return <Link key={d} to={`/admin/portfolio/${d}`} className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-navy/5">
        <div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white"><B.icon size={18} /></span><ArrowRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-royal" /></div>
        <p className="mt-3 font-bold text-navy">{B.title}</p>
        <ul className="mt-2 space-y-1">{TYPES_OF[d].map(t => <li key={t} className="flex items-center justify-between text-sm text-slate-500"><span>{ENTRY[t].plural}</span><span className="font-bold tabular-nums text-navy">{stats ? stats.types[t] : '–'}</span></li>)}</ul>
      </Link> })}
    </div>

    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-navy">Recently updated</h2><Link to="/admin/projects" className="text-sm font-semibold text-royal hover:underline">All entries</Link></div>
        {recent === null ? <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
          : recent.length === 0 ? <p className="p-5 text-sm text-slate-500">Nothing yet. Use the buttons above to add your first entry.</p>
          : <ul className="divide-y divide-slate-100">{recent.map(p => <li key={p.id}><Link to={`/admin/project/${p.id}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
            <Thumb p={p} className="h-12 w-20 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-navy">{p.title}</p><p className="truncate text-xs text-slate-500">{ENTRY[p.entry_type].label} · {p.division.name}</p></div>
            <div className="hidden text-right sm:block"><StatusBadge status={p.status} /><p className="mt-1 text-xs text-slate-400">{timeAgo(p.updated_at)}</p></div>
          </Link></li>)}</ul>}
      </Card>
      <Card>
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4"><ActivityIcon size={16} className="text-royal" /><h2 className="font-bold text-navy">Recent activity</h2></div>
        {activity === null ? <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div>
          : activity.length === 0 ? <p className="p-5 text-sm text-slate-500">Activity will appear here as you work.</p>
          : <ol className="relative space-y-4 p-5 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-slate-200">{activity.map(a => { const href = activityHref(a); const body = <>
            <p className="text-navy"><span className="font-semibold">{describeActivity(a)}</span></p><p className="truncate text-slate-500">{a.summary}</p><p className="text-xs text-slate-400">{timeAgo(a.created_at)}</p></>
            return <li key={a.id} className="relative flex gap-3">
              <span className={`relative z-10 mt-1 h-3 w-3 shrink-0 rounded-full ring-4 ring-white ${a.entity_type === 'request' ? 'bg-violet' : a.action === 'published' ? 'bg-royal' : a.action === 'deleted' ? 'bg-red-500' : a.action === 'unpublished' ? 'bg-amber-500' : 'bg-slate-400'}`} />
              {href ? <Link to={href} className="min-w-0 text-sm hover:opacity-80">{body}</Link> : <div className="min-w-0 text-sm">{body}</div>}
            </li> })}</ol>}
      </Card>
    </div>
  </div>
}
