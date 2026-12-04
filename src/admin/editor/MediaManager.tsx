import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { UploadCloud, Star, Trash2, ArrowLeft, ArrowRight, RefreshCw, Film, Link2, Library, Sparkles, X, AlertTriangle, Loader2, Check, Info } from 'lucide-react'
import { useAdmin } from '../context'
import { addExternalVideo, aiGenerateImage, friendlyError, LIMITS, listMedia, replaceMediaFile, updateMediaAlt, uploadMedia, validateFile, type Media, type ProjectDraft } from '../api'
import { Alert, Button, Field, Input, Modal, Textarea, fmtBytes, useToast } from '../ui'
import { embedUrl } from '../../lib/portfolio'

type Upd = (fn: (d: ProjectDraft) => ProjectDraft) => void
type QItem = { key: string; file: File; preview: string; progress: number; status: 'queued' | 'uploading' | 'error'; error?: string; ctrl: AbortController }

const ACCEPT = [...LIMITS.imageTypes, ...LIMITS.videoTypes].join(',')

/** Adds media to the gallery; first image becomes the cover automatically if none is set. */
export function addToGallery(d: ProjectDraft, items: Media[]): ProjectDraft {
  const gallery = [...d.gallery]
  for (const m of items) if (!gallery.some(g => g.id === m.id)) gallery.push(m)
  const cover = d.cover_media_id ?? (!d.cover_image_url ? gallery.find(m => m.kind === 'image')?.id ?? null : null)
  return { ...d, gallery, cover_media_id: cover }
}

export function MediaManager({ draft, update, compact = false }: { draft: ProjectDraft; update: Upd; compact?: boolean }) {
  const toast = useToast()
  const { server, divisions, categories } = useAdmin()
  const [queue, setQueue] = useState<QItem[]>([])
  const [over, setOver] = useState(false)
  const [rejects, setRejects] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const started = useRef(new Set<string>())
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [libOpen, setLibOpen] = useState(false)
  const [videoOpen, setVideoOpen] = useState(false)
  const [details, setDetails] = useState<Media | null>(null)
  const [aiOpen, setAiOpen] = useState(false)

  // ------------------------------------------------------------------ upload queue ----
  // Up to 3 parallel uploads. `started` guards against double starts (StrictMode, re-renders).
  const start = useCallback((item: QItem) => {
    started.current.add(item.key)
    setQueue(x => x.map(i => i.key === item.key ? { ...i, status: 'uploading' } : i))
    uploadMedia(item.file, { signal: item.ctrl.signal, onProgress: p => setQueue(x => x.map(i => i.key === item.key ? { ...i, progress: p } : i)) })
      .then(m => { update(d => addToGallery(d, [m])); URL.revokeObjectURL(item.preview); setQueue(x => x.filter(i => i.key !== item.key)) })
      .catch(e => {
        if (e?.name === 'AbortError') { URL.revokeObjectURL(item.preview); setQueue(x => x.filter(i => i.key !== item.key)); return }
        setQueue(x => x.map(i => i.key === item.key ? { ...i, status: 'error', error: friendlyError(e) } : i))
      })
      .finally(() => started.current.delete(item.key))
  }, [update])
  useEffect(() => {
    const slots = 3 - queue.filter(i => i.status === 'uploading').length
    queue.filter(i => i.status === 'queued' && !started.current.has(i.key)).slice(0, Math.max(0, slots)).forEach(start)
  }, [queue, start])
  useEffect(() => () => queue.forEach(i => URL.revokeObjectURL(i.preview)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files); const bad: string[] = []; const ok: QItem[] = []
    for (const f of list) { const e = validateFile(f); if (e) bad.push(e); else ok.push({ key: crypto.randomUUID(), file: f, preview: URL.createObjectURL(f), progress: 0, status: 'queued', ctrl: new AbortController() }) }
    setRejects(bad)
    if (ok.length) setQueue(q => [...q, ...ok])
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files) }

  // ------------------------------------------------------------------- gallery ops ----
  const move = (from: number, to: number) => update(d => {
    if (to < 0 || to >= d.gallery.length) return d
    const g = [...d.gallery]; const [x] = g.splice(from, 1); g.splice(to, 0, x); return { ...d, gallery: g }
  })
  const removeFromProject = (m: Media) => update(d => {
    const gallery = d.gallery.filter(g => g.id !== m.id)
    return { ...d, gallery, cover_media_id: d.cover_media_id === m.id ? gallery.find(g => g.kind === 'image')?.id ?? null : d.cover_media_id }
  })
  const replace = async (m: Media, f: File) => {
    try { const n = await replaceMediaFile(m, f); update(d => ({ ...d, gallery: d.gallery.map(g => g.id === m.id ? n : g) })); toast('success', 'File replaced everywhere it is used.') }
    catch (e) { toast('error', friendlyError(e)) }
  }

  const legacyCover = !draft.cover_media_id && draft.cover_image_url
  return <div className="space-y-4">
    {/* Drop zone */}
    <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={onDrop}
      onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${compact ? 'py-8' : 'py-12'} ${over ? 'border-royal bg-royal/5' : 'border-slate-300 bg-slate-50/60 hover:border-royal/60 hover:bg-royal/[0.03]'}`}>
      <span className="grid h-12 w-12 place-items-center rounded-2xl grad-btn text-white shadow-lg shadow-royal/25"><UploadCloud size={22} /></span>
      <p className="mt-3 font-semibold text-navy">Drag images or videos here, or <span className="text-royal underline">browse</span></p>
      <p className="mt-1 text-xs text-slate-500">JPG, PNG, WEBP up to {LIMITS.imageMB} MB · MP4, WEBM up to {LIMITS.videoMB} MB · several files at once. Large images are optimised automatically.</p>
      <input ref={input} type="file" multiple accept={ACCEPT} className="hidden" onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
    </div>
    {!compact && <div className="flex flex-wrap gap-2">
      <Button size="sm" icon={<Library size={14} />} onClick={() => setLibOpen(true)}>Choose from Media Library</Button>
      <Button size="sm" icon={<Link2 size={14} />} onClick={() => setVideoOpen(true)}>Add video link (YouTube / Vimeo)</Button>
      <Button size="sm" variant="subtle" icon={<Sparkles size={14} />} onClick={() => setAiOpen(true)}>Generate cover with AI</Button>
    </div>}
    {rejects.length > 0 && <Alert tone="error"><ul className="space-y-0.5">{rejects.map(r => <li key={r}>{r}</li>)}</ul></Alert>}

    {/* Upload progress */}
    {queue.length > 0 && <ul className="space-y-2">{queue.map(i => <li key={i.key} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
      {i.file.type.startsWith('image/') ? <img src={i.preview} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded-lg bg-navy text-white"><Film size={18} /></span>}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-navy">{i.file.name} <span className="text-xs font-normal text-slate-400">{fmtBytes(i.file.size)}</span></p>
        {i.status === 'error' ? <p className="text-xs text-red-600">{i.error}</p> :
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full grad-btn transition-[width]" style={{ width: `${Math.max(4, i.progress * 100)}%` }} /></div>}
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-slate-500">{i.status === 'queued' ? 'queued' : i.status === 'uploading' ? `${Math.round(i.progress * 100)}%` : ''}</span>
      {i.status === 'error' && <Button size="sm" onClick={() => setQueue(q => q.map(x => x.key === i.key ? { ...x, status: 'queued', error: undefined, progress: 0, ctrl: new AbortController() } : x))}>Retry</Button>}
      <button onClick={() => { if (i.status === 'uploading') i.ctrl.abort(); else { URL.revokeObjectURL(i.preview); setQueue(q => q.filter(x => x.key !== i.key)) } }} aria-label={`Cancel ${i.file.name}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"><X size={16} /></button>
    </li>)}</ul>}

    {legacyCover && <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
      <img src={draft.cover_image_url!} alt="" className="h-14 w-24 rounded-lg object-cover" />
      <div className="flex-1 text-slate-600"><p className="font-semibold text-navy">Current cover (from the original site)</p><p className="text-xs">Upload an image and mark it with the star to replace it.</p></div>
    </div>}

    {/* Gallery */}
    {draft.gallery.length > 0 && <div>
      <p className="mb-2 text-xs text-slate-500"><Info size={12} className="mr-1 inline" />Drag to reorder (or use the arrows). The <Star size={12} className="inline fill-amber-400 text-amber-400" /> image is the cover shown on portfolio cards.</p>
      <ul className={`grid gap-3 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
        {draft.gallery.map((m, i) => {
          const isCover = draft.cover_media_id === m.id
          return <li key={m.id} draggable onDragStart={() => setDragIdx(i)} onDragEnd={() => setDragIdx(null)}
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragIdx !== null && dragIdx !== i) move(dragIdx, i); setDragIdx(null) }}
            className={`group relative overflow-hidden rounded-xl border bg-white transition ${isCover ? 'border-amber-400 ring-2 ring-amber-300/50' : 'border-slate-200'} ${dragIdx === i ? 'opacity-40' : ''}`}>
            <MediaThumb m={m} className="aspect-[4/3] w-full" />
            {isCover && <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase text-navy">Cover</span>}
            <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white">{i + 1}</span>
            <div className="flex items-center justify-between gap-0.5 border-t border-slate-100 p-1">
              <TileBtn label="Move left" onClick={() => move(i, i - 1)} disabled={i === 0}><ArrowLeft size={14} /></TileBtn>
              {m.kind === 'image' && <TileBtn label={isCover ? 'This is the cover' : 'Use as cover'} onClick={() => update(d => ({ ...d, cover_media_id: m.id }))}><Star size={14} className={isCover ? 'fill-amber-400 text-amber-400' : ''} /></TileBtn>}
              {m.storage_path && <label title="Replace file" aria-label="Replace file" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy"><RefreshCw size={14} />
                <input type="file" accept={m.kind === 'image' ? LIMITS.imageTypes.join(',') : LIMITS.videoTypes.join(',')} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) replace(m, f); e.target.value = '' }} /></label>}
              <TileBtn label="Details & alt text" onClick={() => setDetails(m)}><Info size={14} /></TileBtn>
              <TileBtn label="Remove from project" onClick={() => removeFromProject(m)} danger><Trash2 size={14} /></TileBtn>
              <TileBtn label="Move right" onClick={() => move(i, i + 1)} disabled={i === draft.gallery.length - 1}><ArrowRight size={14} /></TileBtn>
            </div>
          </li>
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-400">Removing a file here only detaches it from this project. It stays in the Media Library.</p>
    </div>}

    <LibraryPicker open={libOpen} onClose={() => setLibOpen(false)} exclude={draft.gallery.map(g => g.id)} onPick={ms => { update(d => addToGallery(d, ms)); setLibOpen(false) }} />
    <VideoLinkModal open={videoOpen} onClose={() => setVideoOpen(false)} onAdd={m => { update(d => addToGallery(d, [m])); setVideoOpen(false) }} />
    <MediaDetails m={details} onClose={() => setDetails(null)} onSaved={n => update(d => ({ ...d, gallery: d.gallery.map(g => g.id === n.id ? n : g) }))} />
    <AiCoverModal open={aiOpen} onClose={() => setAiOpen(false)} configured={!!server?.image.configured}
      context={{ title: draft.title, short_description: draft.short_description, division: divisions.find(d => d.id === draft.division_id)?.name ?? '', category: categories.find(c => c.id === draft.category_id)?.name ?? '' }}
      onAccept={m => { update(d => ({ ...addToGallery(d, [m]), cover_media_id: m.id })); setAiOpen(false) }} />
  </div>
}

function TileBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label}
    className={`grid h-8 w-8 place-items-center rounded-lg transition disabled:opacity-30 ${danger ? 'text-slate-400 hover:bg-red-50 hover:text-red-600' : 'text-slate-500 hover:bg-slate-100 hover:text-navy'}`}>{children}</button>
}

export function MediaThumb({ m, className = '' }: { m: Pick<Media, 'kind' | 'url' | 'source' | 'alt_text'>; className?: string }) {
  if (m.kind === 'video') {
    if (m.source === 'external') return <div className={`relative grid place-items-center bg-navy text-white ${className}`}><Film size={22} /><span className="absolute bottom-1.5 left-1.5 right-1.5 truncate text-[10px] text-white/70">{embedUrl(m.url) ? 'Video link' : m.url}</span></div>
    return <video src={m.url} muted preload="metadata" playsInline className={`bg-navy object-cover ${className}`} onMouseEnter={e => e.currentTarget.play().catch(() => {})} onMouseLeave={e => e.currentTarget.pause()} />
  }
  return <img src={m.url} alt={m.alt_text ?? ''} loading="lazy" decoding="async" className={`bg-slate-100 object-cover ${className}`} />
}

function LibraryPicker({ open, onClose, onPick, exclude }: { open: boolean; onClose: () => void; onPick: (m: Media[]) => void; exclude: string[] }) {
  const [items, setItems] = useState<Media[] | null>(null); const [q, setQ] = useState(''); const [sel, setSel] = useState<Media[]>([]); const [err, setErr] = useState('')
  useEffect(() => { if (!open) return; setSel([]); const t = setTimeout(() => listMedia({ q, pageSize: 60 }).then(r => setItems(r.items)).catch(e => setErr(friendlyError(e))), 250); return () => clearTimeout(t) }, [open, q])
  const toggle = (m: Media) => setSel(s => s.some(x => x.id === m.id) ? s.filter(x => x.id !== m.id) : [...s, m])
  return <Modal open={open} onClose={onClose} title="Choose from Media Library" wide footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!sel.length} onClick={() => onPick(sel)}>Add {sel.length || ''} to project</Button></>}>
    <Input placeholder="Search by file name…" value={q} onChange={e => setQ(e.target.value)} />
    {err && <Alert tone="error" className="mt-3">{err}</Alert>}
    {items === null ? <div className="py-10 text-center text-sm text-slate-500"><Loader2 className="mx-auto animate-spin" /></div> : items.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No media found.</p> :
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">{items.map(m => {
        const used = exclude.includes(m.id), on = sel.some(x => x.id === m.id)
        return <li key={m.id}><button type="button" disabled={used} onClick={() => toggle(m)} className={`relative block w-full overflow-hidden rounded-lg border-2 ${on ? 'border-royal' : 'border-transparent'} disabled:opacity-35`} aria-pressed={on} title={m.file_name ?? ''}>
          <MediaThumb m={m} className="aspect-square w-full" />{on && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-royal text-white"><Check size={12} /></span>}
          {used && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-[10px] text-white">in project</span>}
        </button></li>
      })}</ul>}
  </Modal>
}

function VideoLinkModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (m: Media) => void }) {
  const [url, setUrl] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  useEffect(() => { if (open) { setUrl(''); setErr('') } }, [open])
  const add = async () => { setBusy(true); setErr(''); try { onAdd(await addExternalVideo(url)) } catch (e) { setErr(friendlyError(e)) } finally { setBusy(false) } }
  return <Modal open={open} onClose={onClose} title="Add a video link" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!url.trim()} onClick={add}>Add video</Button></>}>
    <Field label="Video URL" hint="YouTube and Vimeo links are embedded on the project page. Other links open in a new tab."><Input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" onKeyDown={e => e.key === 'Enter' && url.trim() && add()} /></Field>
    {err && <Alert tone="error" className="mt-3">{err}</Alert>}
  </Modal>
}

function MediaDetails({ m, onClose, onSaved }: { m: Media | null; onClose: () => void; onSaved: (m: Media) => void }) {
  const [alt, setAlt] = useState(''); const [busy, setBusy] = useState(false); const toast = useToast()
  useEffect(() => setAlt(m?.alt_text ?? ''), [m])
  if (!m) return null
  const save = async () => { setBusy(true); try { await updateMediaAlt(m.id, alt); onSaved({ ...m, alt_text: alt }); toast('success', 'Saved.'); onClose() } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(false) } }
  return <Modal open onClose={onClose} title="File details" footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" loading={busy} onClick={save}>Save</Button></>}>
    <MediaThumb m={m} className="mb-4 max-h-64 w-full rounded-xl" />
    <dl className="mb-4 grid grid-cols-2 gap-2 text-xs text-slate-600"><dt className="font-semibold">File</dt><dd className="break-all">{m.file_name ?? '—'}</dd><dt className="font-semibold">Size</dt><dd>{fmtBytes(m.size_bytes)}</dd><dt className="font-semibold">Dimensions</dt><dd>{m.width && m.height ? `${m.width} × ${m.height}` : '—'}</dd><dt className="font-semibold">Source</dt><dd className="capitalize">{m.source.replace('_', ' ')}</dd></dl>
    <Field label="Alt text" hint="Describe the image for screen readers and search engines."><Textarea value={alt} onChange={e => setAlt(e.target.value)} rows={2} maxLength={300} /></Field>
  </Modal>
}

function AiCoverModal({ open, onClose, configured, context, onAccept }: { open: boolean; onClose: () => void; configured: boolean; context: { title: string; short_description: string; division: string; category: string }; onAccept: (m: Media) => void }) {
  const [direction, setDirection] = useState(''); const [file, setFile] = useState<File | null>(null); const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState<'gen' | 'save' | null>(null); const [err, setErr] = useState('')
  useEffect(() => { if (!open) { if (preview) URL.revokeObjectURL(preview); setFile(null); setPreview(''); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const gen = async () => {
    if (!context.title.trim()) return setErr('Add a project title first so the image reflects the actual project.')
    setBusy('gen'); setErr('')
    try { const f = await aiGenerateImage({ ...context, direction }); if (preview) URL.revokeObjectURL(preview); setFile(f); setPreview(URL.createObjectURL(f)) }
    catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const accept = async () => { if (!file) return; setBusy('save'); try { onAccept(await uploadMedia(file, { source: 'ai_generated', alt: `Illustration for ${context.title}` })) } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) } }
  return <Modal open={open} onClose={onClose} title="Generate a cover with AI" wide footer={file
    ? <><Button onClick={() => { URL.revokeObjectURL(preview); setFile(null); setPreview('') }}>Reject</Button><Button onClick={gen} loading={busy === 'gen'} icon={<RefreshCw size={14} />}>Regenerate</Button><Button variant="primary" loading={busy === 'save'} onClick={accept} icon={<Check size={16} />}>Accept as cover</Button></>
    : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!configured} loading={busy === 'gen'} onClick={gen} icon={<Sparkles size={16} />}>Generate</Button></>}>
    {!configured ? <Alert tone="info">AI image generation is not configured on the server (<code>IMAGE_PROVIDER=openai</code> and <code>OPENAI_API_KEY</code>). Upload an image instead. Everything else keeps working.</Alert> : <>
      <p className="text-sm text-slate-600">Creates an abstract, on-brand illustration based on <strong>{context.title || 'your project'}</strong>. It never imitates app screens or interfaces that don't exist, and contains no text or logos.</p>
      <div className="mt-4"><Field label="Art direction" optional hint='e.g. "warm light, houses and map pins" or "circuit lines and a shield"'><Input value={direction} onChange={e => setDirection(e.target.value)} maxLength={400} /></Field></div>
      {busy === 'gen' && <div className="mt-4 grid aspect-[3/2] place-items-center rounded-xl bg-slate-100 text-sm text-slate-500"><span className="flex items-center gap-2"><Loader2 className="animate-spin" />Generating… this can take up to a minute.</span></div>}
      {preview && busy !== 'gen' && <img src={preview} alt="AI-generated cover preview" className="mt-4 w-full rounded-xl" />}
    </>}
    {err && <Alert tone="error" className="mt-3"><AlertTriangle size={14} className="hidden" />{err}</Alert>}
  </Modal>
}
