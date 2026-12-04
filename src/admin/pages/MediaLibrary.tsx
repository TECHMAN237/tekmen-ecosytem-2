import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Grid3x3, List, Search, UploadCloud, Copy, Trash2, RefreshCw, Images, Loader2, ExternalLink } from 'lucide-react'
import { deleteMedia, friendlyError, LIMITS, listMedia, listProjects, mediaUsage, replaceMediaFile, updateMediaAlt, uploadMedia, validateFile, type Media, type ProjectListItem, type Usage } from '../api'
import { MediaThumb } from '../editor/MediaManager'
import { Alert, Button, Card, EmptyState, Field, Modal, Select, Skeleton, Textarea, fmtBytes, timeAgo, useConfirm, useToast } from '../ui'

const PAGE = 40
const SOURCES: Record<string, string> = { upload: 'Upload', website_preview: 'Website preview', screenshot: 'Screenshot', ai_generated: 'AI generated', external: 'External link' }

export default function MediaLibrary() {
  const [params, setParams] = useSearchParams()
  const kind = (params.get('kind') ?? '') as '' | 'image' | 'video', source = params.get('source') ?? '', projectId = params.get('project') ?? ''
  const [view, setView] = useState<'grid' | 'list'>(() => { try { return (localStorage.getItem('tekmen-media-view') as 'grid' | 'list') || 'grid' } catch { return 'grid' } })
  const [q, setQ] = useState(''); const [debounced, setDebounced] = useState('')
  const [items, setItems] = useState<Media[] | null>(null); const [total, setTotal] = useState(0); const [page, setPage] = useState(0)
  const [err, setErr] = useState(''); const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [selected, setSelected] = useState<Media | null>(null)
  const [uploading, setUploading] = useState<{ name: string; p: number }[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  useEffect(() => { const t = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(t) }, [q])
  useEffect(() => { try { localStorage.setItem('tekmen-media-view', view) } catch { /* ignore */ } }, [view])
  useEffect(() => { listProjects({ pageSize: 200 }).then(r => setProjects(r.items)).catch(() => {}) }, [])
  const load = useCallback((reset = true) => {
    setErr(''); const p = reset ? 0 : page + 1
    listMedia({ kind, source, q: debounced, projectId: projectId || undefined, page: p, pageSize: PAGE })
      .then(r => { setItems(x => reset || !x ? r.items : [...x, ...r.items]); setTotal(r.total); setPage(p) })
      .catch(e => setErr(friendlyError(e)))
  }, [kind, source, debounced, projectId, page])
  useEffect(() => { setItems(null); load(true) }, [kind, source, debounced, projectId]) // eslint-disable-line react-hooks/exhaustive-deps

  const setFilter = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }) }
  const upload = async (files: FileList) => {
    const list = Array.from(files)
    for (const f of list) { const e = validateFile(f); if (e) { toast('error', e); continue }
      setUploading(u => [...u, { name: f.name, p: 0 }])
      try { await uploadMedia(f, { onProgress: p => setUploading(u => u.map(x => x.name === f.name ? { ...x, p } : x)) }) } catch (e) { toast('error', `${f.name}: ${friendlyError(e)}`) }
      setUploading(u => u.filter(x => x.name !== f.name))
    }
    load(true)
  }

  return <div className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-2xl font-extrabold text-navy">Media Library</h1><p className="mt-1 text-sm text-slate-500">Every image and video across the ecosystem: uploads, website previews, screenshots and AI images.</p></div>
      <Button variant="primary" icon={<UploadCloud size={16} />} onClick={() => fileRef.current?.click()}>Upload files</Button>
      <input ref={fileRef} type="file" multiple accept={[...LIMITS.imageTypes, ...LIMITS.videoTypes].join(',')} className="hidden" onChange={e => { if (e.target.files) upload(e.target.files); e.target.value = '' }} />
    </div>
    {uploading.map(u => <div key={u.name} className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200"><Loader2 size={16} className="animate-spin text-royal" /><span className="flex-1 truncate">{u.name}</span><span className="tabular-nums text-slate-500">{Math.round(u.p * 100)}%</span></div>)}

    <Card className="p-3"><div className="flex flex-col gap-2 lg:flex-row">
      <label className="relative flex-1"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by file name…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-royal focus:ring-4 focus:ring-royal/10" /></label>
      <Select aria-label="Media type" value={kind} onChange={e => setFilter('kind', e.target.value)} className="lg:w-36"><option value="">All types</option><option value="image">Images</option><option value="video">Videos</option></Select>
      <Select aria-label="Source" value={source} onChange={e => setFilter('source', e.target.value)} className="lg:w-44"><option value="">All sources</option>{Object.entries(SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      <Select aria-label="Project" value={projectId} onChange={e => setFilter('project', e.target.value)} className="lg:w-56"><option value="">All projects</option>{projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</Select>
      <div className="flex rounded-xl border border-slate-200 p-0.5">{(['grid', 'list'] as const).map(v => <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={`${v} view`} className={`grid h-9 w-10 place-items-center rounded-lg ${view === v ? 'bg-navy text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{v === 'grid' ? <Grid3x3 size={16} /> : <List size={16} />}</button>)}</div>
    </div></Card>

    {err && <Alert tone="error">{err}</Alert>}
    {items === null ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
      : items.length === 0 ? <Card><EmptyState icon={<Images />} title="No media found" text={q || kind || source || projectId ? 'Try different filters.' : 'Upload files here or while creating a project.'} /></Card>
      : view === 'grid'
        ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{items.map(m => <li key={m.id}><button onClick={() => setSelected(m)} className="group block w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:shadow-lg">
          <MediaThumb m={m} className="aspect-square w-full" />
          <div className="p-2"><p className="truncate text-xs font-medium text-navy">{m.file_name ?? 'Untitled'}</p><p className="text-[11px] text-slate-400">{SOURCES[m.source]} · {fmtBytes(m.size_bytes)}</p></div>
        </button></li>)}</ul>
        : <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-3">File</th><th className="p-3">Type</th><th className="p-3">Source</th><th className="p-3">Size</th><th className="p-3">Uploaded</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{items.map(m => <tr key={m.id} onClick={() => setSelected(m)} className="cursor-pointer hover:bg-slate-50">
            <td className="p-3"><div className="flex items-center gap-3"><MediaThumb m={m} className="h-10 w-14 shrink-0 rounded-md" /><span className="truncate font-medium text-navy">{m.file_name ?? m.url}</span></div></td>
            <td className="p-3 capitalize">{m.kind}</td><td className="p-3">{SOURCES[m.source]}</td><td className="p-3 tabular-nums">{fmtBytes(m.size_bytes)}</td><td className="p-3 text-slate-500">{timeAgo(m.created_at)}</td>
          </tr>)}</tbody></table></Card>}
    {items && items.length < total && <div className="text-center"><Button onClick={() => load(false)}>Load more ({total - items.length} remaining)</Button></div>}

    <MediaDetailModal m={selected} onClose={() => setSelected(null)} onChanged={() => { setSelected(null); load(true) }} />
  </div>
}

function MediaDetailModal({ m, onClose, onChanged }: { m: Media | null; onClose: () => void; onChanged: () => void }) {
  const [usage, setUsage] = useState<Usage[] | null>(null); const [alt, setAlt] = useState(''); const [busy, setBusy] = useState<string | null>(null)
  const toast = useToast(); const confirm = useConfirm()
  useEffect(() => { if (!m) return; setUsage(null); setAlt(m.alt_text ?? ''); mediaUsage(m.id).then(setUsage).catch(() => setUsage([])) }, [m])
  if (!m) return null
  const copy = async () => { try { await navigator.clipboard.writeText(m.url); toast('success', 'URL copied.') } catch { toast('error', 'Could not copy. Select the URL manually.') } }
  const del = async () => {
    const published = (usage ?? []).filter(u => u.status === 'published')
    const ok = await confirm({
      title: published.length ? 'This file is used by published content' : 'Delete this file?', danger: true, confirm: published.length ? 'Delete anyway' : 'Delete',
      body: usage && usage.length ? <><p>It is used by:</p><ul className="mt-2 list-disc pl-5">{usage.map(u => <li key={u.project_id + u.as_cover}><strong>{u.title}</strong> ({u.status}{u.as_cover ? ', cover' : ''})</li>)}</ul><p className="mt-3">Deleting removes it from these projects{published.length ? ' and from the live website' : ''}. This cannot be undone.</p></> : 'It is not used by any project. This cannot be undone.',
    })
    if (!ok) return
    setBusy('delete'); try { await deleteMedia(m); toast('success', 'File deleted.'); onChanged() } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) }
  }
  const replace = async (f: File) => { setBusy('replace'); try { await replaceMediaFile(m, f); toast('success', 'File replaced everywhere it is used.'); onChanged() } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) } }
  const saveAlt = async () => { setBusy('alt'); try { await updateMediaAlt(m.id, alt); toast('success', 'Alt text saved.') } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) } }

  return <Modal open onClose={onClose} title="File details" wide footer={<>
    <Button variant="danger" icon={<Trash2 size={16} />} loading={busy === 'delete'} disabled={usage === null} onClick={del}>Delete</Button>
    <span className="flex-1" />
    <Button icon={<Copy size={16} />} onClick={copy}>Copy URL</Button>
    {m.storage_path && <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-slate-50 ${busy === 'replace' ? 'pointer-events-none opacity-60' : ''}`}>{busy === 'replace' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}Replace
      <input type="file" className="hidden" accept={m.kind === 'image' ? LIMITS.imageTypes.join(',') : LIMITS.videoTypes.join(',')} onChange={e => { const f = e.target.files?.[0]; if (f) replace(f); e.target.value = '' }} /></label>}
  </>}>
    <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
      <div className="overflow-hidden rounded-xl bg-slate-100">{m.kind === 'video' && m.source !== 'external' ? <video src={m.url} controls className="w-full" /> : <MediaThumb m={m} className="max-h-[420px] w-full object-contain" />}</div>
      <div className="space-y-4 text-sm">
        <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 text-slate-600">
          <dt className="font-semibold text-navy">File</dt><dd className="break-all">{m.file_name ?? '—'}</dd>
          <dt className="font-semibold text-navy">Type</dt><dd>{m.mime_type ?? m.kind}</dd>
          <dt className="font-semibold text-navy">Source</dt><dd>{SOURCES[m.source]}</dd>
          <dt className="font-semibold text-navy">Size</dt><dd>{fmtBytes(m.size_bytes)}</dd>
          <dt className="font-semibold text-navy">Dimensions</dt><dd>{m.width && m.height ? `${m.width} × ${m.height}` : '—'}</dd>
          <dt className="font-semibold text-navy">Uploaded</dt><dd>{new Date(m.created_at).toLocaleString()}</dd>
          <dt className="font-semibold text-navy">URL</dt><dd className="break-all"><a href={m.url} target="_blank" rel="noopener" className="text-royal hover:underline">{m.url.length > 70 ? m.url.slice(0, 70) + '…' : m.url}<ExternalLink size={12} className="ml-1 inline" /></a></dd>
        </dl>
        <div><p className="mb-1.5 font-semibold text-navy">Used by</p>{usage === null ? <p className="text-slate-400">Checking…</p> : usage.length === 0 ? <p className="text-slate-500">Not used by any project.</p> :
          <ul className="space-y-1">{usage.map(u => <li key={u.project_id + u.as_cover}><Link to={`/admin/project/${u.project_id}`} className="text-royal hover:underline">{u.title}</Link> <span className="text-xs text-slate-500">({u.status}{u.as_cover ? ', cover' : ''})</span></li>)}</ul>}</div>
        <Field label="Alt text"><Textarea rows={2} value={alt} onChange={e => setAlt(e.target.value)} maxLength={300} /></Field>
        <Button size="sm" onClick={saveAlt} loading={busy === 'alt'} disabled={alt === (m.alt_text ?? '')}>Save alt text</Button>
      </div>
    </div>
  </Modal>
}
