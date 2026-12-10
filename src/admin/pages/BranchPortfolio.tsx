// One page per branch, organised like its public portfolio:
//   Agency → Graphic design (visual wall + bulk upload) · Video editing · Tech & Web
//   Innovation → projects · Team → competitions · Community → activities
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Search, Pencil, Eye, EyeOff, Trash2, Star, ExternalLink, UploadCloud, Check, X, Loader2, ImageOff, Play, CalendarDays, Trophy, CheckSquare } from 'lucide-react'
import { useAdmin } from '../context'
import {
  countTypes, deleteMany, deleteProject, emptyDraft, friendlyError, LIMITS, listProjects, saveProject, setManyStatus, setProjectFlags, setProjectStatus,
  titleFromFile, uploadMedia, validateFile, type EntryType, type ProjectListItem, type Status,
} from '../api'
import { isDivision, RESULT_LABEL, videoInfo, type DivisionSlug } from '../../lib/portfolio'
import { Alert, Button, Card, Chips, Drawer, EmptyState, Input, Select, Skeleton, StatusBadge, Toggle, timeAgo, useConfirm, useToast } from '../ui'
import { BRANCH, ENTRY, TYPES_OF, VISUAL_TYPES } from '../types'
import { EntryEditor } from '../editor/EntryForm'

const PAGE = 48

export function entryThumb(p: Pick<ProjectListItem, 'cover' | 'cover_image_url' | 'website_preview' | 'video_url'>): string | null {
  return (p.cover?.kind === 'image' ? p.cover.url : null) ?? p.cover_image_url ?? p.website_preview?.image ?? (p.video_url ? videoInfo(p.video_url)?.thumb ?? null : null)
}

export default function BranchPortfolio() {
  const { division: dParam } = useParams()
  const division: DivisionSlug | null = isDivision(dParam) ? dParam : null
  if (!division) return <Alert tone="error">Unknown branch.</Alert>
  return <Branch key={division} division={division} />
}

function Branch({ division }: { division: DivisionSlug }) {
  const types = TYPES_OF[division]
  const [params, setParams] = useSearchParams()
  const type: EntryType = types.find(t => t === params.get('tab')) ?? types[0]
  const status = (params.get('status') ?? '') as Status | ''
  const q = params.get('q') ?? ''
  const [search, setSearch] = useState(q)
  const [items, setItems] = useState<ProjectListItem[] | null>(null)
  const [total, setTotal] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [err, setErr] = useState('')
  const [counts, setCounts] = useState<Partial<Record<EntryType, number>>>({})
  const [drawer, setDrawer] = useState<{ id?: string; type?: EntryType } | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate(); const toast = useToast(); const confirm = useConfirm()
  const branch = BRANCH[division]
  const meta = ENTRY[type]
  const reqId = useRef(0)

  const setP = (patch: Record<string, string>) => {
    const n = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k)
    setParams(n, { replace: true })
  }
  const load = useCallback(() => {
    const id = ++reqId.current
    setErr(''); setSelected(new Set())
    listProjects({ division, type, status, q, pageSize: PAGE, sort: 'order' })
      .then(r => { if (id === reqId.current) { setItems(r.items); setTotal(r.total) } })
      .catch(e => { if (id === reqId.current) setErr(friendlyError(e)) })
    countTypes(types).then(setCounts).catch(() => {})
  }, [division, type, status, q]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setItems(null); load() }, [load])
  useEffect(() => setSearch(q), [q])
  useEffect(() => { const t = setTimeout(() => { if (search !== q) setP({ q: search.trim() }) }, 350); return () => clearTimeout(t) }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const more = () => {
    if (!items || loadingMore) return
    setLoadingMore(true)
    listProjects({ division, type, status, q, pageSize: PAGE, page: Math.floor(items.length / PAGE), sort: 'order' })
      .then(r => setItems(x => [...(x ?? []), ...r.items.filter(n => !(x ?? []).some(o => o.id === n.id))]))
      .catch(e => toast('error', friendlyError(e))).finally(() => setLoadingMore(false))
  }
  const open = (p: ProjectListItem) => p.entry_type === 'product' ? navigate(`/admin/project/${p.id}`) : setDrawer({ id: p.id })
  const add = (t: EntryType) => t === 'product' ? navigate('/admin/new/product') : setDrawer({ type: t })
  const act = async (fn: () => Promise<void>, ok: string) => {
    if (busy) return
    setBusy(true)
    try { await fn(); toast('success', ok); load() } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(false) }
  }
  const togglePublish = (p: ProjectListItem) => act(() => setProjectStatus(p.id, p.status === 'published' ? 'draft' : 'published'), p.status === 'published' ? `“${p.title}” is hidden (kept as a draft).` : `“${p.title}” is live.`)
  const remove = async (p: ProjectListItem) => {
    if (await confirm({ title: `Delete this ${ENTRY[p.entry_type].label.toLowerCase()}?`, danger: true, confirm: 'Delete permanently', body: <>“{p.title}” will be removed from the dashboard and the website. <strong>This cannot be undone.</strong> To hide it, unpublish it instead.</> }))
      act(() => deleteProject(p.id), 'Deleted.')
  }
  const bulk = async (kind: 'publish' | 'unpublish' | 'delete') => {
    const ids = [...selected]
    if (kind === 'delete' && !(await confirm({ title: `Delete ${ids.length} entr${ids.length > 1 ? 'ies' : 'y'}?`, danger: true, confirm: 'Delete permanently', body: 'They will be removed from the dashboard and the website. This cannot be undone.' }))) return
    act(() => kind === 'delete' ? deleteMany(ids) : setManyStatus(ids, kind === 'publish' ? 'published' : 'draft'),
      kind === 'delete' ? `${ids.length} deleted.` : kind === 'publish' ? `${ids.length} published.` : `${ids.length} hidden (kept as drafts).`)
  }
  const toggleSel = (id: string) => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return <div className="space-y-5 pb-16">
    {/* header */}
    <div className="relative overflow-hidden rounded-3xl bg-[#0a0f22] p-6 text-white sm:p-7">
      <div className="dotgrid absolute inset-0 opacity-60" aria-hidden /><div className="absolute -right-16 -top-20 h-64 w-64 rounded-full blur-3xl" style={{ background: `${meta.accent}55` }} aria-hidden />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15"><branch.icon size={22} /></span>
          <div><h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{branch.title}</h1><p className="mt-1 max-w-xl text-sm text-white/65">{branch.text}</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {types.map(t => <button key={t} onClick={() => t === 'visual' ? setP({ tab: 'visual', upload: '1' }) : add(t)}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm font-semibold ring-1 ring-white/10 transition hover:bg-white/15">
            <Plus size={16} />{ENTRY[t].add}</button>)}
          <a href={`/portfolio/${division}${type !== 'visual' && division === 'agency' ? `?tab=${type}` : ''}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/70 hover:text-white"><ExternalLink size={15} />Public page</a>
        </div>
      </div>
    </div>

    {/* tabs (Agency) */}
    {types.length > 1 && <div role="tablist" aria-label="Content type" className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 ring-1 ring-slate-200">
      {types.map(t => { const m = ENTRY[t]; const on = t === type; return <button key={t} role="tab" aria-selected={on} onClick={() => setP({ tab: t === types[0] ? '' : t, upload: '' })}
        className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-navy text-white shadow-md shadow-navy/20' : 'text-slate-600 hover:bg-slate-50 hover:text-navy'}`}>
        <m.icon size={16} />{m.plural}{counts[t] !== undefined && <span className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${on ? 'bg-white/15' : 'bg-slate-100 text-slate-500'}`}>{counts[t]}</span>}
      </button> })}
    </div>}

    {type === 'visual' && <VisualUploader divisionSlug={division} highlight={params.get('upload') === '1'} onAdded={load} />}

    {/* toolbar */}
    <Card className="p-3"><div className="flex flex-col gap-2 md:flex-row md:items-center">
      <label className="relative flex-1"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${meta.plural.toLowerCase()}…`} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-royal focus:ring-4 focus:ring-royal/10" /></label>
      <Select aria-label="Status" value={status} onChange={e => setP({ status: e.target.value })} className="md:w-44"><option value="">All statuses</option><option value="published">Live</option><option value="draft">Drafts</option><option value="archived">Archived</option></Select>
      {type === 'visual' && items && items.length > 0 && <Button icon={<CheckSquare size={16} />} onClick={() => setSelected(s => s.size === items.length ? new Set() : new Set(items.map(i => i.id)))}>{selected.size === items.length ? 'Clear selection' : 'Select all'}</Button>}
    </div></Card>

    {err && <Alert tone="error">{err} <button className="ml-2 font-semibold underline" onClick={load}>Retry</button></Alert>}

    {items === null ? <div className={type === 'visual' ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>{Array.from({ length: type === 'visual' ? 10 : 6 }, (_, i) => <Skeleton key={i} className={type === 'visual' ? 'aspect-[4/5] rounded-2xl' : 'h-72 rounded-2xl'} />)}</div>
      : items.length === 0 ? <Card><EmptyState icon={<meta.icon />} title={q || status ? 'Nothing matches these filters' : `No ${meta.plural.toLowerCase()} yet`}
        text={q || status ? 'Try another search or status.' : meta.hint}
        action={q || status ? <Button onClick={() => { setSearch(''); setP({ q: '', status: '' }) }}>Clear filters</Button> : type !== 'visual' && <Button variant="primary" icon={<Plus size={16} />} onClick={() => add(type)}>{meta.add}</Button>} /></Card>
      : type === 'visual' ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {items.map(p => <VisualTile key={p.id} p={p} selected={selected.has(p.id)} selecting={selected.size > 0} onSelect={() => toggleSel(p.id)} onOpen={() => open(p)} onPublish={() => togglePublish(p)} onDelete={() => remove(p)} />)}
      </div>
      : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(p => <EntryCard key={p.id} p={p} onOpen={() => open(p)} onPublish={() => togglePublish(p)} onDelete={() => remove(p)}
          onFeature={() => act(() => setProjectFlags(p.id, { is_featured: !p.is_featured }), p.is_featured ? 'No longer shown first.' : 'Shown first.')} />)}
      </div>}
    {items && items.length < total && <div className="text-center"><Button loading={loadingMore} onClick={more}>Load more ({total - items.length} left)</Button></div>}

    {/* bulk actions */}
    {selected.size > 0 && <div className="pop fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[94vw] flex-wrap items-center gap-2 rounded-2xl bg-navy px-4 py-3 text-white shadow-2xl shadow-navy/40">
      <span className="mr-1 text-sm font-semibold">{selected.size} selected</span>
      <Button size="sm" variant="primary" icon={<Eye size={14} />} loading={busy} onClick={() => bulk('publish')}>Publish</Button>
      <Button size="sm" icon={<EyeOff size={14} />} disabled={busy} onClick={() => bulk('unpublish')}>Unpublish</Button>
      <Button size="sm" variant="danger" icon={<Trash2 size={14} />} disabled={busy} onClick={() => bulk('delete')}>Delete</Button>
      <button onClick={() => setSelected(new Set())} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Clear selection"><X size={16} /></button>
    </div>}

    <Drawer open={!!drawer} onClose={() => setDrawer(null)} title={drawer?.id ? `Edit ${ENTRY[type].label.toLowerCase()}` : ENTRY[drawer?.type ?? type].add} subtitle={branch.title}>
      {drawer && <EntryEditor key={drawer.id ?? drawer.type} id={drawer.id} type={drawer.type} mode="drawer" onDone={changed => { setDrawer(null); if (changed) load() }} />}
    </Drawer>
  </div>
}

// ----------------------------------------------------------------------- visuals ----
function VisualTile({ p, selected, selecting, onSelect, onOpen, onPublish, onDelete }: { p: ProjectListItem; selected: boolean; selecting: boolean; onSelect: () => void; onOpen: () => void; onPublish: () => void; onDelete: () => void }) {
  const src = entryThumb(p)
  return <div className={`group relative aspect-[4/5] overflow-hidden rounded-2xl bg-slate-100 shadow-sm ring-1 transition ${selected ? 'ring-4 ring-royal' : 'ring-black/5 hover:shadow-lg'}`}>
    <button type="button" onClick={selecting ? onSelect : onOpen} className="absolute inset-0" aria-label={selecting ? `Select ${p.title}` : `Edit ${p.title}`}>
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" /> : <span className="grid h-full place-items-center text-slate-400"><ImageOff /></span>}
    </button>
    <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={selected ? 'Unselect' : 'Select'}
      className={`absolute left-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg ring-1 transition ${selected ? 'bg-royal text-white ring-royal' : 'bg-white/90 text-transparent ring-black/10 opacity-0 group-hover:opacity-100 focus:opacity-100'} ${selecting ? 'opacity-100' : ''}`}><Check size={15} /></button>
    <div className="pointer-events-none absolute right-2.5 top-2.5 flex gap-1">
      {p.is_featured && <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/90"><Star size={14} className="fill-amber-400 text-amber-400" /></span>}
      {p.status !== 'published' && <span className="rounded-lg bg-amber-400 px-2 py-1 text-[11px] font-bold text-navy">{p.status === 'draft' ? 'Draft' : 'Archived'}</span>}
    </div>
    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 via-night/50 to-transparent p-3 pt-10 text-white opacity-0 transition group-hover:opacity-100">
      <p className="truncate text-sm font-bold">{p.title}</p>
      <p className="truncate text-[11px] text-white/70">{[p.project_type, p.client_name].filter(Boolean).join(' · ') || 'Graphic design'}</p>
      <div className="pointer-events-auto mt-2 flex gap-1">
        <TileBtn label="Edit" onClick={onOpen}><Pencil size={14} /></TileBtn>
        <TileBtn label={p.status === 'published' ? 'Unpublish' : 'Publish'} onClick={onPublish}>{p.status === 'published' ? <EyeOff size={14} /> : <Eye size={14} />}</TileBtn>
        <TileBtn label="Delete" onClick={onDelete} danger><Trash2 size={14} /></TileBtn>
      </div>
    </div>
  </div>
}
const TileBtn = ({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) =>
  <button type="button" onClick={onClick} title={label} aria-label={label} className={`grid h-8 w-8 place-items-center rounded-lg bg-white/15 backdrop-blur transition hover:bg-white/30 ${danger ? 'hover:!bg-red-500' : ''}`}>{children}</button>

type QItem = { key: string; file: File; preview: string; progress: number; status: 'queued' | 'uploading' | 'done' | 'error'; error?: string }

/** Drop many visuals at once: each image becomes its own Graphic Design entry (name taken from the file). */
function VisualUploader({ divisionSlug, highlight, onAdded }: { divisionSlug: DivisionSlug; highlight: boolean; onAdded: () => void }) {
  const { divisions } = useAdmin()
  const toast = useToast()
  const divisionId = divisions.find(d => d.slug === divisionSlug)?.id ?? ''
  const [format, setFormat] = useState('')
  const [client, setClient] = useState('')
  const [publish, setPublish] = useState(true)
  const [queue, setQueue] = useState<QItem[]>([])
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const started = useRef(new Set<string>())
  const opts = useRef({ format, client, publish }); opts.current = { format, client, publish }
  const refresh = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { if (highlight) box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [highlight])

  const start = useCallback((item: QItem) => {
    started.current.add(item.key)
    setQueue(x => x.map(i => i.key === item.key ? { ...i, status: 'uploading' } : i))
    const o = opts.current
    uploadMedia(item.file, { alt: titleFromFile(item.file.name), onProgress: p => setQueue(x => x.map(i => i.key === item.key ? { ...i, progress: p } : i)) })
      .then(m => saveProject({ ...emptyDraft(divisionId, 'visual'), title: titleFromFile(item.file.name), project_type: o.format, client_name: o.client, cover_media_id: m.id, gallery: [m], status: o.publish ? 'published' : 'draft' }))
      .then(() => {
        setQueue(x => x.map(i => i.key === item.key ? { ...i, status: 'done', progress: 1 } : i))
        if (refresh.current) clearTimeout(refresh.current)
        refresh.current = setTimeout(onAdded, 600) // one list refresh for a burst of uploads
      })
      .catch(e => setQueue(x => x.map(i => i.key === item.key ? { ...i, status: 'error', error: friendlyError(e) } : i)))
      .finally(() => started.current.delete(item.key))
  }, [divisionId, onAdded])
  useEffect(() => {
    const slots = 3 - queue.filter(i => i.status === 'uploading').length
    queue.filter(i => i.status === 'queued' && !started.current.has(i.key)).slice(0, Math.max(0, slots)).forEach(start)
  }, [queue, start])
  useEffect(() => () => queue.forEach(i => URL.revokeObjectURL(i.preview)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const addFiles = (files: FileList | File[]) => {
    const bad: string[] = [], ok: QItem[] = []
    for (const f of Array.from(files)) {
      const e = validateFile(f)
      if (e || !f.type.startsWith('image/')) bad.push(e ?? `${f.name}: only images go in Graphic Design (use “Add a video” for videos).`)
      else ok.push({ key: crypto.randomUUID(), file: f, preview: URL.createObjectURL(f), progress: 0, status: 'queued' })
    }
    if (bad.length) toast('error', bad[0] + (bad.length > 1 ? ` (+${bad.length - 1} more)` : ''))
    if (ok.length) setQueue(q => [...q.filter(i => i.status !== 'done'), ...ok])
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files) }
  const done = queue.filter(i => i.status === 'done').length
  const active = queue.some(i => i.status === 'queued' || i.status === 'uploading')

  return <div ref={box}><Card className={`overflow-hidden ${highlight ? 'ring-4 ring-royal/15' : ''}`}>
    <div className="grid gap-0 lg:grid-cols-[1fr_320px]">
      <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={onDrop} onClick={() => input.current?.click()}
        role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
        className={`m-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${over ? 'border-royal bg-royal/5' : 'border-slate-300 bg-gradient-to-br from-slate-50 to-royal/[0.03] hover:border-royal/60'}`}>
        <span className="grid h-14 w-14 place-items-center rounded-2xl grad-btn text-white shadow-lg shadow-royal/25"><UploadCloud size={24} /></span>
        <p className="mt-3 text-base font-bold text-navy">Drop your visuals here</p>
        <p className="mt-1 text-sm text-slate-500">Flyers, posters, logos… several at once. Each image becomes its own entry, named after its file.</p>
        <p className="mt-1 text-xs text-slate-400">JPG, PNG or WEBP up to {LIMITS.imageMB} MB · optimised automatically</p>
        <input ref={input} type="file" multiple accept={LIMITS.imageTypes.join(',')} className="hidden" onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
      </div>
      <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-5 lg:border-l lg:border-t-0">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Applied to this upload <span className="font-normal normal-case tracking-normal">(optional)</span></p>
        <div><p className="mb-1.5 text-sm font-semibold text-navy">Format</p><Chips label="Format" options={VISUAL_TYPES.slice(0, 7).map(v => ({ value: v, label: v }))} value={format} onChange={setFormat} /></div>
        <div><p className="mb-1.5 text-sm font-semibold text-navy">Client</p><Input value={client} onChange={e => setClient(e.target.value)} placeholder="Who are they for?" maxLength={120} /></div>
        <Toggle checked={publish} onChange={setPublish} label="Publish immediately" hint={publish ? 'They appear in the Graphic Design gallery right away.' : 'Saved as drafts; publish them later.'} />
      </div>
    </div>
    {queue.length > 0 && <div className="border-t border-slate-100 px-4 py-3">
      <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold text-navy">{active ? <span className="inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin text-royal" />Uploading {queue.length - done} of {queue.length}…</span> : `${done} visual${done === 1 ? '' : 's'} ${publish ? 'published' : 'saved as drafts'}`}</span>
        {!active && <button className="text-xs font-semibold text-slate-500 hover:text-navy" onClick={() => setQueue([])}>Clear</button>}</div>
      <ul className="flex gap-2 overflow-x-auto pb-1">{queue.map(i => <li key={i.key} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200" title={i.error ?? i.file.name}>
        <img src={i.preview} alt="" className={`h-full w-full object-cover ${i.status === 'done' ? '' : 'opacity-60'}`} />
        {i.status === 'uploading' && <span className="absolute inset-x-1 bottom-1 h-1 overflow-hidden rounded-full bg-white/70"><span className="block h-full grad-btn" style={{ width: `${Math.max(6, i.progress * 100)}%` }} /></span>}
        {i.status === 'done' && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-royal text-white"><Check size={12} /></span>}
        {i.status === 'error' && <button onClick={() => setQueue(q => q.map(x => x.key === i.key ? { ...x, status: 'queued', error: undefined, progress: 0 } : x))} className="absolute inset-0 grid place-items-center bg-red-600/80 text-[10px] font-bold text-white">Retry</button>}
      </li>)}</ul>
    </div>}
  </Card></div>
}

// ----------------------------------------------------------------- other entries ----
function EntryCard({ p, onOpen, onPublish, onDelete, onFeature }: { p: ProjectListItem; onOpen: () => void; onPublish: () => void; onDelete: () => void; onFeature: () => void }) {
  const src = entryThumb(p)
  const info = p.video_url ? videoInfo(p.video_url) : null
  const facts = useMemo(() => {
    switch (p.entry_type) {
      case 'video': return [info ? (info.short ? 'YouTube Short' : info.provider === 'youtube' ? 'YouTube' : 'Vimeo') : p.cover?.kind === 'video' ? 'Uploaded file' : 'No video yet', p.client_name].filter(Boolean)
      case 'competition': return [p.category?.name, p.project_date && new Date(p.project_date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })].filter(Boolean)
      case 'activity': return [p.category?.name, p.project_date && new Date(p.project_date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean)
      default: return [p.category?.name, p.project_type].filter(Boolean)
    }
  }, [p, info])
  return <Card className="group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-navy/5">
    <button type="button" onClick={onOpen} className="relative block aspect-video overflow-hidden bg-gradient-to-br from-navy to-[#2a2f6b] text-left">
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        : p.cover?.kind === 'video' ? <video src={p.cover.url} muted preload="metadata" className="h-full w-full object-cover" />
        : <span className="grid h-full place-items-center text-white/40"><ImageOff size={22} /></span>}
      {p.entry_type === 'video' && <span className="absolute inset-0 grid place-items-center"><span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-navy shadow-lg"><Play size={18} className="ml-0.5 fill-navy" /></span></span>}
      <span className="absolute left-3 top-3 flex gap-1.5"><StatusBadge status={p.status} />{p.is_featured && <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-navy"><Star size={11} className="fill-amber-400 text-amber-400" />First</span>}</span>
      {p.result && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-night/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur"><Trophy size={11} />{RESULT_LABEL[p.result]}</span>}
    </button>
    <div className="flex flex-1 flex-col p-4">
      <button type="button" onClick={onOpen} className="text-left"><p className="line-clamp-1 font-bold text-navy group-hover:text-royal">{p.title}</p></button>
      {facts.length > 0 && <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">{(p.entry_type === 'competition' || p.entry_type === 'activity') && p.project_date && <CalendarDays size={12} />}{facts.join(' · ')}</p>}
      {p.short_description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.short_description}</p>}
      <div className="mt-auto flex items-center gap-0.5 pt-3">
        <span className="mr-auto text-[11px] text-slate-400">Updated {timeAgo(p.updated_at)}</span>
        <IconBtn label="Edit" onClick={onOpen}><Pencil size={15} /></IconBtn>
        <IconBtn label={p.status === 'published' ? 'Unpublish' : 'Publish'} onClick={onPublish}>{p.status === 'published' ? <EyeOff size={15} /> : <Eye size={15} />}</IconBtn>
        <IconBtn label={p.is_featured ? 'Stop showing first' : 'Show first'} onClick={onFeature}><Star size={15} className={p.is_featured ? 'fill-amber-400 text-amber-400' : ''} /></IconBtn>
        {p.status === 'published' && <a href={`/portfolio/project/${p.slug}`} target="_blank" rel="noopener" title="View on the website" aria-label="View on the website" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy"><ExternalLink size={15} /></a>}
        <IconBtn label="Delete" onClick={onDelete} danger><Trash2 size={15} /></IconBtn>
      </div>
    </div>
  </Card>
}
function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} title={label} aria-label={label} className={`grid h-8 w-8 place-items-center rounded-lg transition ${danger ? 'text-slate-400 hover:bg-red-50 hover:text-red-600' : 'text-slate-500 hover:bg-slate-100 hover:text-navy'}`}>{children}</button>
}
