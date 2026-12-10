import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Search, Pencil, Eye, EyeOff, Trash2, Star, ExternalLink, FolderKanban, Zap, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAdmin } from '../context'
import { deleteProject, friendlyError, listProjects, setProjectFlags, setProjectStatus, type ProjectListItem, type Status } from '../api'
import { isDivision, DIVISIONS, type DivisionSlug } from '../../lib/portfolio'
import { Alert, Button, Card, EmptyState, Select, Skeleton, StatusBadge, timeAgo, useConfirm, useToast } from '../ui'
import { Thumb } from './Overview'
import { ENTRY } from '../types'

const PAGE = 20
const HEAD: Record<string, { title: string; text: string }> = {
  all: { title: 'All entries', text: 'Search everything published by the four branches: visuals, videos, websites, projects, competitions and activities.' },
  agency: { title: 'TEKMEN Revolution Agency', text: 'Graphic design, video editing and websites.' },
  innovation: { title: 'TEKMEN Innovation Solutions', text: 'Web & mobile apps, AI, IoT and digital platforms.' },
  team: { title: 'TEKMEN Revolution Team', text: 'Hackathons, competitions, events and achievements.' },
  community: { title: 'TEKMEN Revolution Community', text: 'Community projects, events, initiatives and collaborations.' },
}

export default function ProjectsPage() {
  const { division: dParam } = useParams()
  const division: DivisionSlug | undefined = isDivision(dParam) ? dParam : undefined
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? '', status = (params.get('status') ?? '') as Status | '', page = Math.max(0, Number(params.get('page') ?? 0) || 0)
  const sort = (params.get('sort') ?? 'updated') as 'updated' | 'order'
  const [search, setSearch] = useState(q)
  const [data, setData] = useState<{ items: ProjectListItem[]; total: number } | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const toast = useToast(); const confirm = useConfirm()
  const { divisions } = useAdmin()

  const set = (patch: Record<string, string>) => {
    const n = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k)
    if (!('page' in patch)) n.delete('page')
    setParams(n, { replace: true })
  }
  const load = useCallback(() => {
    setErr('')
    listProjects({ division, status, q, page, pageSize: PAGE, sort }).then(setData).catch(e => setErr(friendlyError(e)))
  }, [division, status, q, page, sort])
  useEffect(() => { setData(null); load() }, [load])
  useEffect(() => setSearch(q), [q])
  useEffect(() => { const t = setTimeout(() => { if (search !== q) set({ q: search.trim() }) }, 350); return () => clearTimeout(t) }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (p: ProjectListItem, fn: () => Promise<void>, ok: string) => {
    if (busy) return
    setBusy(p.id)
    try { await fn(); toast('success', ok); load() } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) }
  }
  const togglePublish = (p: ProjectListItem) => p.status === 'published'
    ? act(p, () => setProjectStatus(p.id, 'draft'), `"${p.title}" is no longer public. Its data is kept as a draft.`)
    : act(p, () => setProjectStatus(p.id, 'published'), `"${p.title}" is now live on the website.`)
  const remove = async (p: ProjectListItem) => {
    const ok = await confirm({ title: 'Delete project?', danger: true, confirm: 'Delete permanently', body: <>“{p.title}” will be removed from the dashboard and the website. Its images and videos stay in the Media Library. <strong>This cannot be undone.</strong> To hide it temporarily, unpublish it instead.</> })
    if (ok) act(p, () => deleteProject(p.id), 'Project deleted.')
  }

  const head = HEAD[division ?? 'all']
  const divisionName = division && DIVISIONS.find(d => d.slug === division)?.name
  const newHref = `/admin/new/product`
  const pages = data ? Math.ceil(data.total / PAGE) : 0

  return <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-2xl font-extrabold text-navy">{head.title}</h1><p className="mt-1 text-sm text-slate-500">{head.text}</p></div>
      <div className="flex gap-2">
        <Link to="/admin/project/new?mode=quick"><Button icon={<Zap size={16} />}>Quick add</Button></Link>
        <Link to={newHref}><Button variant="primary" icon={<Plus size={16} />}>Add a project</Button></Link>
      </div>
    </div>

    <Card className="p-3">
      <div className="flex flex-col gap-2 md:flex-row">
        <label className="relative flex-1"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${divisionName ?? 'all'} projects by title, description or client…`} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-royal focus:ring-4 focus:ring-royal/10" /></label>
        <Select aria-label="Status" value={status} onChange={e => set({ status: e.target.value })} className="md:w-44"><option value="">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option><option value="archived">Archived</option></Select>
        <Select aria-label="Sort" value={sort} onChange={e => set({ sort: e.target.value === 'updated' ? '' : e.target.value })} className="md:w-48"><option value="updated">Recently updated</option><option value="order">Display order</option></Select>
      </div>
    </Card>

    {err && <Alert tone="error">{err} <button className="ml-2 font-semibold underline" onClick={load}>Retry</button></Alert>}

    <Card className="overflow-hidden">
      {data === null ? <div className="space-y-3 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
        : data.items.length === 0 ? <EmptyState icon={<FolderKanban />} title={q || status ? 'No projects match these filters' : 'No projects yet'}
          text={q || status ? 'Try a different search or status.' : divisionName ? `Add the first ${divisionName} project.` : 'Add your first project to get started.'}
          action={q || status ? <Button onClick={() => { setSearch(''); set({ q: '', status: '' }) }}>Clear filters</Button> : <Link to={newHref}><Button variant="primary" icon={<Plus size={16} />}>Add New Project</Button></Link>} />
        : <ul className="divide-y divide-slate-100">{data.items.map(p => <li key={p.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${busy === p.id ? 'opacity-60' : ''}`}>
          <Link to={`/admin/project/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
            <Thumb p={p} className="h-14 w-24 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate font-semibold text-navy">{p.is_featured && <Star size={14} className="shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}{p.title}</p>
              <p className="truncate text-xs text-slate-500">{ENTRY[p.entry_type]?.label ?? 'Entry'} · {!division && `${p.division.name} · `}{p.category?.name ?? 'No category'} · updated {timeAgo(p.updated_at)}</p>
            </div>
          </Link>
          <div className="flex items-center gap-1.5 sm:shrink-0">
            <StatusBadge status={p.status} />
            <div className="ml-auto flex items-center gap-0.5 sm:ml-3">
              <IconBtn label="Edit" onClick={undefined} to={`/admin/project/${p.id}`}><Pencil size={16} /></IconBtn>
              <IconBtn label={p.status === 'published' ? 'Unpublish' : 'Publish'} onClick={() => togglePublish(p)}>{p.status === 'published' ? <EyeOff size={16} /> : <Eye size={16} />}</IconBtn>
              <IconBtn label={p.is_featured ? 'Remove from featured' : 'Feature on homepage'} onClick={() => act(p, () => setProjectFlags(p.id, { is_featured: !p.is_featured }), p.is_featured ? 'Removed from featured.' : 'Marked as featured.')}><Star size={16} className={p.is_featured ? 'fill-amber-400 text-amber-400' : ''} /></IconBtn>
              {p.status === 'published' && <IconBtn label="View on website" href={`/portfolio/project/${p.slug}`}><ExternalLink size={16} /></IconBtn>}
              <IconBtn label="Delete" onClick={() => remove(p)} danger><Trash2 size={16} /></IconBtn>
            </div>
          </div>
        </li>)}</ul>}
      {data && pages > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm">
        <span className="text-slate-500">{page * PAGE + 1}–{Math.min(data.total, (page + 1) * PAGE)} of {data.total}</span>
        <div className="flex gap-1"><Button size="sm" disabled={page === 0} onClick={() => set({ page: String(page - 1) })} icon={<ChevronLeft size={14} />}>Prev</Button><Button size="sm" disabled={page + 1 >= pages} onClick={() => set({ page: String(page + 1) })}>Next<ChevronRight size={14} /></Button></div>
      </div>}
    </Card>
    {!division && divisions.length > 0 && <p className="text-xs text-slate-400">Tip: use the division pages in the sidebar to work on one pillar at a time.</p>}
  </div>
}

function IconBtn({ label, onClick, to, href, danger, children }: { label: string; onClick?: () => void; to?: string; href?: string; danger?: boolean; children: React.ReactNode }) {
  const cls = `grid h-9 w-9 place-items-center rounded-lg transition ${danger ? 'text-slate-400 hover:bg-red-50 hover:text-red-600' : 'text-slate-500 hover:bg-slate-100 hover:text-navy'}`
  if (to) return <Link to={to} className={cls} title={label} aria-label={label}>{children}</Link>
  if (href) return <a href={href} target="_blank" rel="noopener" className={cls} title={label} aria-label={label}>{children}</a>
  return <button type="button" onClick={onClick} className={cls} title={label} aria-label={label}>{children}</button>
}
