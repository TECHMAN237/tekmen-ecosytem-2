import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, Palette, Cpu, Image as ImageIcon, Film, CheckCircle2, FileEdit, Plus, Sparkles, Zap, Activity as ActivityIcon, ImageOff } from 'lucide-react'
import { useAdmin } from '../context'
import { listProjects, loadActivity, loadStats, friendlyError, type Activity, type ProjectListItem } from '../api'
import { describeActivity } from '../Layout'
import { Alert, Card, Skeleton, StatusBadge, timeAgo, EmptyState, Button } from '../ui'

type Stats = Awaited<ReturnType<typeof loadStats>>

export function Thumb({ p, className = '' }: { p: Pick<ProjectListItem, 'cover' | 'cover_image_url' | 'website_preview' | 'title'>; className?: string }) {
  const src = p.cover?.kind === 'image' ? p.cover.url : p.cover_image_url ?? p.website_preview?.image
  if (p.cover?.kind === 'video') return <video src={p.cover.url} muted preload="metadata" className={`bg-navy object-cover ${className}`} />
  return src ? <img src={src} alt="" loading="lazy" className={`bg-slate-100 object-cover ${className}`} /> : <div className={`grid place-items-center bg-gradient-to-br from-navy to-[#2a2f6b] text-white/50 ${className}`}><ImageOff size={18} /></div>
}

export default function Overview() {
  const { divisions, email, server } = useAdmin()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recent, setRecent] = useState<ProjectListItem[] | null>(null)
  const [activity, setActivity] = useState<Activity[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    loadStats(divisions).then(setStats).catch(e => setErr(friendlyError(e)))
    listProjects({ pageSize: 6 }).then(r => setRecent(r.items)).catch(e => setErr(friendlyError(e)))
    loadActivity(8).then(setActivity).catch(() => setActivity([]))
  }, [divisions])

  const tiles = stats ? [
    { label: 'Total projects', value: stats.total, icon: FolderKanban, to: '/admin/projects' },
    { label: 'Agency projects', value: stats.agency, icon: Palette, to: '/admin/projects/agency' },
    { label: 'Innovation projects', value: stats.innovation, icon: Cpu, to: '/admin/projects/innovation' },
    { label: 'Published', value: stats.published, icon: CheckCircle2, to: '/admin/projects?status=published' },
    { label: 'Drafts', value: stats.drafts, icon: FileEdit, to: '/admin/projects?status=draft' },
    { label: 'Images uploaded', value: stats.images, icon: ImageIcon, to: '/admin/media?kind=image' },
    { label: 'Videos', value: stats.videos, icon: Film, to: '/admin/media?kind=video' },
    { label: 'Team + Community', value: stats.team + stats.community, icon: Zap, to: '/admin/projects/team' },
  ] : null
  const hour = new Date().getHours()

  return <div className="space-y-6">
    <div className="relative overflow-hidden rounded-3xl bg-[#0c1124] p-6 text-white sm:p-8">
      <div className="dotgrid absolute inset-0" aria-hidden /><div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-violet/30 blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm text-white/60">{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, {email.split('@')[0]}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Your ecosystem portfolio</h1>
          <p className="mt-2 max-w-lg text-sm text-white/65">Upload, describe and publish work for all four TEKMEN pillars. Published projects appear on the website immediately.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/project/new" className="inline-flex items-center gap-2 rounded-xl grad-btn px-4 py-2.5 text-sm font-semibold shadow-lg shadow-royal/30 hover:brightness-110"><Plus size={16} />Add New Project</Link>
          <Link to="/admin/project/new?mode=quick" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/15"><Zap size={16} />Quick add</Link>
          <Link to="/admin/ai" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/15"><Sparkles size={16} />Describe by voice</Link>
        </div>
      </div>
    </div>

    {err && <Alert tone="error">{err}</Alert>}
    {server && !server.ai.configured && <Alert tone="info">AI writing is not configured yet. Everything else works; add <code>ANTHROPIC_API_KEY</code> on the server to enable it (see Website Settings).</Alert>}

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles ? tiles.map(t => <Link key={t.label} to={t.to} className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
        <div className="flex items-center justify-between"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-royal/10 to-violet/10 text-royal"><t.icon size={18} /></span></div>
        <p className="mt-3 text-2xl font-extrabold tabular-nums text-navy sm:text-3xl">{t.value}</p><p className="text-xs font-medium text-slate-500 sm:text-sm">{t.label}</p>
      </Link>) : Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)}
    </div>

    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-navy">Recently updated projects</h2><Link to="/admin/projects" className="text-sm font-semibold text-royal hover:underline">View all</Link></div>
        {recent === null ? <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
          : recent.length === 0 ? <EmptyState icon={<FolderKanban />} title="No projects yet" text="Create your first project. You can save it as a draft and publish later." action={<Link to="/admin/project/new"><Button variant="primary" icon={<Plus size={16} />}>Add New Project</Button></Link>} />
          : <ul className="divide-y divide-slate-100">{recent.map(p => <li key={p.id}><Link to={`/admin/project/${p.id}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
            <Thumb p={p} className="h-12 w-20 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-navy">{p.title}</p><p className="truncate text-xs text-slate-500">{p.division.name}{p.category ? ` · ${p.category.name}` : ''}</p></div>
            <div className="hidden text-right sm:block"><StatusBadge status={p.status} /><p className="mt-1 text-xs text-slate-400">{timeAgo(p.updated_at)}</p></div>
          </Link></li>)}</ul>}
      </Card>
      <Card>
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4"><ActivityIcon size={16} className="text-royal" /><h2 className="font-bold text-navy">Recent activity</h2></div>
        {activity === null ? <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div>
          : activity.length === 0 ? <p className="p-5 text-sm text-slate-500">Activity will appear here as you work.</p>
          : <ol className="relative space-y-4 p-5 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-slate-200">{activity.map(a => <li key={a.id} className="relative flex gap-3">
            <span className={`relative z-10 mt-1 h-3 w-3 shrink-0 rounded-full ring-4 ring-white ${a.action === 'published' ? 'bg-emerald-500' : a.action === 'deleted' ? 'bg-red-500' : a.action === 'unpublished' ? 'bg-amber-500' : 'bg-royal'}`} />
            <div className="min-w-0 text-sm"><p className="text-navy"><span className="font-semibold">{describeActivity(a)}</span></p><p className="truncate text-slate-500">{a.summary}</p><p className="text-xs text-slate-400">{timeAgo(a.created_at)}</p></div>
          </li>)}</ol>}
      </Card>
    </div>
  </div>
}
