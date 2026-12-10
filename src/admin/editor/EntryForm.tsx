// One short form per kind of portfolio entry. It only asks for what that kind is made of:
//   visual      → the image (+ name, format, client)
//   video       → a YouTube/Vimeo link or a video file (+ title, client, one line)
//   website     → the address (details filled from the site), a screenshot, two lines, status
//   competition → name, type, EXACT result, date, place, what was presented, photos
//   activity    → name, type, date, place, description, photos
// Innovation projects (full case studies) keep the multi-step ProjectEditor.
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UploadCloud, Film, Link2, Trash2, Save, Send, EyeOff, ExternalLink, Wand2, Camera, Download, RefreshCw, ArrowLeft, Star, Globe } from 'lucide-react'
import { useAdmin } from '../context'
import {
  deleteProject, emptyDraft, fetchSitePreview, friendlyError, getProject, importRemoteImage, isValidHttpUrl, LIMITS, normalizeUrlInput,
  saveProject, slugify, titleFromFile, TYPE_DIVISION, uploadMedia, validateDraft, validateFile,
  type EntryType, type ProjectDraft, type SitePreviewResult, type Status,
} from '../api'
import { Alert, Button, Card, Chips, Field, Input, Spinner, StatusBadge, TagInput, Textarea, Toggle, useConfirm, useToast } from '../ui'
import { MediaManager } from './MediaManager'
import { ENTRY, RESULTS, STATUS_PRESETS, VISUAL_TYPES } from '../types'
import { videoInfo } from '../../lib/portfolio'
import { ProjectCard, VideoPlayer } from '../../components/PortfolioParts'
import { toPublic } from './PreviewStep'

type Upd = (fn: (d: ProjectDraft) => ProjectDraft) => void
type SaveKind = 'draft' | 'publish' | 'save' | 'unpublish'

// --------------------------------------------------------------------------- page ----
/** Full-page version (links from the dashboard, notifications, /admin/new/:type). */
export function EntryPage({ id, type }: { id?: string; type?: EntryType }) {
  return <EntryEditor id={id} type={type} mode="page" />
}

export function EntryEditor({ id, type, mode = 'page', onDone }: { id?: string; type?: EntryType; mode?: 'page' | 'drawer'; onDone?: (changed: boolean) => void }) {
  const { divisions, categories } = useAdmin()
  const navigate = useNavigate(); const toast = useToast(); const confirm = useConfirm()
  const [draft, setDraft] = useState<ProjectDraft | null>(null)
  const [saved, setSaved] = useState('null')
  const [loadErr, setLoadErr] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState<SaveKind | 'delete' | null>(null)
  const busy = useRef(false)

  useEffect(() => {
    let alive = true
    if (id) getProject(id).then(d => { if (alive) { setDraft(d); setSaved(JSON.stringify(d)) } }).catch(e => alive && setLoadErr(friendlyError(e)))
    else if (type) {
      const div = divisions.find(d => d.slug === TYPE_DIVISION[type])
      const d = emptyDraft(div?.id ?? '', type); setDraft(d); setSaved(JSON.stringify(d))
    }
    return () => { alive = false }
  }, [id, type, divisions])

  const update: Upd = useCallback(fn => setDraft(d => (d ? fn(d) : d)), [])
  const set = useCallback((p: Partial<ProjectDraft>) => update(d => ({ ...d, ...p, ...('title' in p && !d.slugTouched ? { slug: slugify(p.title ?? '') } : {}) })), [update])
  const dirty = !!draft && JSON.stringify(draft) !== saved
  useEffect(() => {
    if (!dirty || mode !== 'page') return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirty, mode])

  if (loadErr) return <Alert tone="error">{loadErr}</Alert>
  if (!draft) return <Spinner label="Loading…" />
  const meta = ENTRY[draft.entry_type]
  const savedStatus: Status = JSON.parse(saved)?.status ?? 'draft'
  const isLive = !!draft.id && savedStatus === 'published'
  const division = TYPE_DIVISION[draft.entry_type]
  const backTo = `/admin/portfolio/${division}${division === 'agency' ? `?tab=${draft.entry_type}` : ''}`

  const save = async (kind: SaveKind) => {
    if (busy.current) return // duplicate-submission guard
    const status: Status = kind === 'publish' ? 'published' : kind === 'draft' || kind === 'unpublish' ? 'draft' : draft.status
    const next = { ...draft, status, title: draft.title.trim() || (draft.entry_type === 'visual' ? 'Visual' : ''), slug: draft.slug || slugify(draft.title || meta.label) }
    const errs = validateDraft(next, status === 'published')
    setErrors(errs)
    if (errs.length) { toast('error', errs[0]); return }
    busy.current = true; setSaving(kind)
    try {
      const newId = await saveProject(next)
      const fresh = await getProject(newId)
      setDraft(fresh); setSaved(JSON.stringify(fresh)); setErrors([])
      toast('success', kind === 'publish' ? `Published: “${fresh.title}” is live on the website.` : kind === 'unpublish' ? 'Unpublished. It is hidden but kept as a draft.' : status === 'published' ? 'Changes are live on the website.' : 'Draft saved.')
      if (mode === 'drawer') onDone?.(true)
      else if (!id) navigate(`/admin/project/${newId}`, { replace: true })
    } catch (e) { toast('error', friendlyError(e)) }
    finally { busy.current = false; setSaving(null) }
  }
  const remove = async () => {
    if (!draft.id) return
    const ok = await confirm({ title: `Delete this ${meta.label.toLowerCase()}?`, danger: true, confirm: 'Delete permanently', body: <>“{draft.title}” will be removed from the dashboard and the website. Uploaded files stay in the Media Library. <strong>This cannot be undone.</strong> To hide it temporarily, unpublish it instead.</> })
    if (!ok) return
    setSaving('delete')
    try { await deleteProject(draft.id); toast('success', 'Deleted.'); if (mode === 'drawer') onDone?.(true); else navigate(backTo) }
    catch (e) { toast('error', friendlyError(e)) } finally { setSaving(null) }
  }
  const cancel = async () => {
    if (dirty && !(await confirm({ title: 'Discard unsaved changes?', danger: true, confirm: 'Discard', body: 'Your changes since the last save will be lost. Uploaded files stay in the Media Library.' }))) return
    if (mode === 'drawer') onDone?.(false); else navigate(backTo)
  }

  const actions = <div className="flex flex-wrap items-center gap-2">
    {draft.id && <Button variant="ghost" icon={<Trash2 size={16} />} className="!text-red-600 hover:!bg-red-50" loading={saving === 'delete'} disabled={!!saving} onClick={remove}>Delete</Button>}
    <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
      <Button variant="ghost" onClick={cancel}>{mode === 'drawer' ? 'Close' : 'Cancel'}</Button>
      {isLive ? <>
        <Button icon={<EyeOff size={16} />} loading={saving === 'unpublish'} disabled={!!saving} onClick={() => save('unpublish')}>Unpublish</Button>
        <Button variant="primary" icon={<Save size={16} />} loading={saving === 'save'} disabled={!!saving || !dirty} onClick={() => save('save')}>{dirty ? 'Update live' : 'Saved'}</Button>
      </> : <>
        <Button icon={<Save size={16} />} loading={saving === 'draft'} disabled={!!saving} onClick={() => save('draft')}>Save draft</Button>
        <Button variant="primary" icon={<Send size={16} />} loading={saving === 'publish'} disabled={!!saving} onClick={() => save('publish')}>Publish</Button>
      </>}
    </div>
  </div>

  const form = <div className="space-y-5">
    {errors.length > 0 && <Alert tone="error"><ul className="list-disc pl-4">{errors.map(e => <li key={e}>{e}</li>)}</ul></Alert>}
    {draft.is_legacy_static && <Alert tone="info">This entry is also built into the compiled {division === 'agency' ? 'TEKMEN Revolution Agency' : 'TEKMEN Innovation Solutions'} site. Changes update the hub portfolio (<code>/portfolio</code>); the compiled site keeps its own copy until it is rebuilt.</Alert>}
    {draft.entry_type === 'visual' && <VisualFields draft={draft} set={set} update={update} />}
    {draft.entry_type === 'video' && <VideoFields draft={draft} set={set} update={update} />}
    {draft.entry_type === 'website' && <WebsiteFields draft={draft} set={set} update={update} />}
    {(draft.entry_type === 'competition' || draft.entry_type === 'activity') && <EventFields draft={draft} set={set} update={update} categories={categories.filter(c => c.division_id === draft.division_id && (c.is_active || c.id === draft.category_id))} />}
    {draft.entry_type === 'product' && <Alert tone="info">Projects use the full editor. <Link className="font-semibold underline" to={draft.id ? `/admin/project/${draft.id}` : '/admin/new/product'}>Open it</Link>.</Alert>}
    <Section title="Visibility">
      <Toggle checked={draft.is_featured} onChange={v => set({ is_featured: v })} label="Show first" hint={draft.entry_type === 'visual' || draft.entry_type === 'video' ? 'Puts it at the top of its tab on the portfolio.' : 'Puts it at the top of the portfolio (and the homepage for projects).'} />
    </Section>
  </div>

  if (mode === 'drawer') return <div className="-m-5 flex min-h-full flex-col">
    <div className="flex-1 p-5">{form}</div>
    <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white/95 px-5 py-3 backdrop-blur">{actions}</div>
  </div>

  return <div className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <Link to={backTo} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-royal"><ArrowLeft size={14} />{meta.plural}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${meta.accent}, #101A39)` }}><meta.icon size={19} /></span>
          <h1 className="truncate text-2xl font-extrabold text-navy">{draft.id ? draft.title || `Untitled ${meta.label.toLowerCase()}` : meta.add}</h1>
          {draft.id && <StatusBadge status={savedStatus} />}{dirty && <span className="text-xs font-semibold text-amber-600">Unsaved changes</span>}
        </div>
        <p className="mt-1 text-sm text-slate-500">{meta.hint}</p>
      </div>
      {isLive && <a href={`/portfolio/project/${draft.slug}`} target="_blank" rel="noopener"><Button size="sm" icon={<ExternalLink size={14} />}>View live</Button></a>}
    </div>
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {form}
      <div className="space-y-4 xl:sticky xl:top-24 xl:self-start"><LivePreview draft={draft} /></div>
    </div>
    <div className="sticky bottom-0 z-20 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">{actions}</div>
  </div>
}

// ------------------------------------------------------------------------ pieces ----
function Section({ title, hint, children, aside }: { title: string; hint?: string; children: ReactNode; aside?: ReactNode }) {
  return <Card className="p-5">
    <div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-bold text-navy">{title}</h2>{hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}</div>{aside}</div>
    <div className="space-y-4">{children}</div>
  </Card>
}

/** One image (a visual, a website screenshot): drop / browse / replace / remove, with upload progress. */
function ImageSlot({ draft, update, label, tall }: { draft: ProjectDraft; update: Upd; label: string; tall?: boolean }) {
  const toast = useToast()
  const [progress, setProgress] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const cover = draft.gallery.find(m => m.id === draft.cover_media_id)
  const src = cover?.kind === 'image' ? cover.url : draft.cover_image_url
  const pick = async (f?: File) => {
    if (!f) return
    const e = validateFile(f)
    if (e || !f.type.startsWith('image/')) return toast('error', e ?? 'Choose an image (JPG, PNG or WEBP).')
    setProgress(0)
    try {
      const m = await uploadMedia(f, { alt: draft.title || titleFromFile(f.name), onProgress: setProgress })
      update(d => ({ ...d, gallery: [m, ...d.gallery.filter(g => g.id !== d.cover_media_id)], cover_media_id: m.id, title: d.title || titleFromFile(f.name) }))
    } catch (x) { toast('error', friendlyError(x)) } finally { setProgress(null) }
  }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); void pick(e.dataTransfer.files?.[0]) }
  const remove = () => update(d => ({ ...d, gallery: d.gallery.filter(g => g.id !== d.cover_media_id), cover_media_id: null, cover_image_url: null }))
  return <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
    <input ref={input} type="file" accept={LIMITS.imageTypes.join(',')} className="hidden" onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} />
    {src ? <div className={`group relative overflow-hidden rounded-2xl border bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:20px_20px] ${over ? 'border-royal ring-4 ring-royal/15' : 'border-slate-200'}`}>
      <img src={src} alt={label} className={`mx-auto w-auto object-contain ${tall ? 'max-h-[460px]' : 'max-h-72'}`} />
      {progress !== null && <UploadOverlay progress={progress} />}
      <div className="absolute right-3 top-3 flex gap-1.5">
        <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => input.current?.click()} disabled={progress !== null}>Replace</Button>
        <Button size="sm" variant="ghost" className="!bg-white/90 !text-red-600" icon={<Trash2 size={14} />} onClick={remove} disabled={progress !== null}>Remove</Button>
      </div>
    </div> : <button type="button" onClick={() => input.current?.click()}
      className={`relative flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${tall ? 'py-16' : 'py-10'} ${over ? 'border-royal bg-royal/5' : 'border-slate-300 bg-slate-50/60 hover:border-royal/60 hover:bg-royal/[0.03]'}`}>
      {progress !== null && <UploadOverlay progress={progress} />}
      <span className="grid h-12 w-12 place-items-center rounded-2xl grad-btn text-white shadow-lg shadow-royal/25"><UploadCloud size={22} /></span>
      <span className="mt-3 font-semibold text-navy">Drop the {label.toLowerCase()} here, or <span className="text-royal underline">browse</span></span>
      <span className="mt-1 text-xs text-slate-500">JPG, PNG or WEBP up to {LIMITS.imageMB} MB. Large images are optimised automatically.</span>
    </button>}
  </div>
}
function UploadOverlay({ progress }: { progress: number }) {
  return <div className="absolute inset-0 grid place-items-center bg-white/80 backdrop-blur-sm"><div className="w-48 text-center">
    <p className="text-sm font-semibold text-navy">Uploading… {Math.round(progress * 100)}%</p>
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full grad-btn transition-[width]" style={{ width: `${Math.max(4, progress * 100)}%` }} /></div>
  </div></div>
}

/** A free-text field with one-click suggestions (format of a visual, status of a website). */
function SuggestField({ label, hint, value, onChange, options, placeholder, optional = true }: { label: string; hint?: string; value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; optional?: boolean }) {
  const opts = options.map(o => ({ value: o, label: o }))
  if (value && !options.includes(value)) opts.push({ value, label: value })
  return <Field label={label} optional={optional} hint={hint}>
    <Chips label={label} options={opts} value={value} onChange={v => onChange(v)} />
    <Input className="mt-2" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? 'Or type another one…'} maxLength={80} />
  </Field>
}

// ------------------------------------------------------------------------ visual ----
function VisualFields({ draft, set, update }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; update: Upd }) {
  return <>
    <Section title="The visual" hint="The image is all a visual needs. It appears in the Graphic Design gallery.">
      <ImageSlot draft={draft} update={update} label="Image" tall />
    </Section>
    <Section title="Details" hint="Only the name is required; it describes the image for screen readers and search engines.">
      <Field label="Name" counter={[draft.title.length, 200]}><Input value={draft.title} onChange={e => set({ title: e.target.value })} placeholder="e.g. Flyer for the 20 May celebration" maxLength={200} /></Field>
      <SuggestField label="Format" value={draft.project_type} onChange={v => set({ project_type: v })} options={VISUAL_TYPES} />
      <Field label="Client" optional><Input value={draft.client_name} onChange={e => set({ client_name: e.target.value })} placeholder="Who was it made for?" maxLength={120} /></Field>
    </Section>
  </>
}

// ------------------------------------------------------------------------- video ----
function VideoFields({ draft, set, update }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; update: Upd }) {
  const toast = useToast()
  const file = draft.gallery.find(m => m.kind === 'video')
  const [source, setSource] = useState<'link' | 'file'>(file && !draft.video_url ? 'file' : 'link')
  const [progress, setProgress] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const url = normalizeUrlInput(draft.video_url)
  const info = url && isValidHttpUrl(url) ? videoInfo(url) : null
  const upload = async (f?: File) => {
    if (!f) return
    const e = validateFile(f)
    if (e || !f.type.startsWith('video/')) return toast('error', e ?? 'Choose a video (MP4 or WEBM).')
    setProgress(0)
    try {
      const m = await uploadMedia(f, { alt: draft.title || titleFromFile(f.name), onProgress: setProgress })
      update(d => ({ ...d, video_url: '', gallery: [m, ...d.gallery.filter(g => g.kind !== 'video')], cover_media_id: m.id, title: d.title || titleFromFile(f.name) }))
    } catch (x) { toast('error', friendlyError(x)) } finally { setProgress(null) }
  }
  const switchTo = (s: 'link' | 'file') => {
    setSource(s)
    if (s === 'link') update(d => ({ ...d, gallery: d.gallery.filter(g => g.kind !== 'video'), cover_media_id: d.gallery.find(g => g.id === d.cover_media_id)?.kind === 'video' ? null : d.cover_media_id }))
    else set({ video_url: '' })
  }
  return <>
    <Section title="The video" hint="Paste a YouTube or Vimeo link (recommended), or upload the file.">
      <div className="inline-flex rounded-xl bg-slate-100 p-1">
        {([['link', 'YouTube / Vimeo link', Link2], ['file', 'Upload a file', Film]] as const).map(([k, l, I]) =>
          <button key={k} type="button" onClick={() => switchTo(k)} className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${source === k ? 'bg-white text-navy shadow-sm' : 'text-slate-500 hover:text-navy'}`}><I size={15} />{l}</button>)}
      </div>
      {source === 'link' ? <>
        <Field label="Video link" hint={info ? `Detected: ${info.provider === 'youtube' ? (info.short ? 'YouTube Short (vertical)' : 'YouTube video') : 'Vimeo video'}. The thumbnail comes from ${info.provider === 'youtube' ? 'YouTube' : 'Vimeo'} automatically.` : 'e.g. https://youtu.be/… or https://youtube.com/shorts/…'}
          error={draft.video_url && !isValidHttpUrl(url) ? 'Enter a valid link.' : undefined}>
          <Input value={draft.video_url} onChange={e => set({ video_url: e.target.value })} placeholder="https://youtu.be/…" inputMode="url" />
        </Field>
        {info && <div className={info.short ? 'mx-auto max-w-[260px]' : ''}><VideoPlayer url={url} title={draft.title || 'Video preview'} /></div>}
      </> : <>
        <input ref={input} type="file" accept={LIMITS.videoTypes.join(',')} className="hidden" onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }} />
        {file ? <div className="relative space-y-2">
          <video src={file.url} controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
          {progress !== null && <UploadOverlay progress={progress} />}
          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => input.current?.click()} disabled={progress !== null}>Replace the file</Button>
        </div> : <button type="button" onClick={() => input.current?.click()} className="relative flex w-full flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center hover:border-royal/60">
          {progress !== null && <UploadOverlay progress={progress} />}
          <span className="grid h-12 w-12 place-items-center rounded-2xl grad-btn text-white"><Film size={22} /></span>
          <span className="mt-3 font-semibold text-navy">Choose a video file</span>
          <span className="mt-1 text-xs text-slate-500">MP4 or WEBM, up to {LIMITS.videoMB} MB. Longer videos: put them on YouTube and paste the link.</span>
        </button>}
      </>}
    </Section>
    <Section title="Details">
      <Field label="Title" counter={[draft.title.length, 200]}><Input value={draft.title} onChange={e => set({ title: e.target.value })} placeholder="e.g. Promo spot — Godwin" maxLength={200} /></Field>
      <Field label="Client" optional><Input value={draft.client_name} onChange={e => set({ client_name: e.target.value })} maxLength={120} /></Field>
      <Field label="One line about it" optional counter={[draft.short_description.length, 220]}><Textarea rows={2} value={draft.short_description} onChange={e => set({ short_description: e.target.value })} maxLength={600} placeholder="What was edited, for what occasion…" /></Field>
    </Section>
  </>
}

// ----------------------------------------------------------------------- website ----
function WebsiteFields({ draft, set, update }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; update: Upd }) {
  const { server } = useAdmin()
  const toast = useToast()
  const [preview, setPreview] = useState<SitePreviewResult | null>(null)
  const [busy, setBusy] = useState<'fetch' | 'image' | 'shot' | null>(null)
  const [err, setErr] = useState('')
  const url = normalizeUrlInput(draft.website_url)
  const fill = async () => {
    if (!url || !isValidHttpUrl(url)) return setErr('Enter a valid website address first.')
    setBusy('fetch'); setErr('')
    try {
      const r = await fetchSitePreview(url); setPreview(r); const m = r.metadata
      update(d => ({ ...d, website_url: url, website_preview: { title: m.title, description: m.description, siteName: m.siteName, image: m.image, favicon: m.favicon, fetchedAt: r.fetchedAt, finalUrl: r.finalUrl },
        title: d.title || (m.siteName ?? m.title ?? '').slice(0, 200), short_description: d.short_description || (m.description ?? '').slice(0, 600) }))
      toast('success', 'Empty fields were filled with text taken directly from the website. Check them.')
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const importImg = async (mode: 'image' | 'shot') => {
    const m = preview?.metadata; if (!m) return
    setBusy(mode); setErr('')
    try {
      const media = mode === 'image' ? await importRemoteImage('image', m.image!, 'website_preview', `${m.title ?? 'Website'} preview`)
        : await importRemoteImage('screenshot', preview!.finalUrl, 'screenshot', `Screenshot of ${m.title ?? preview!.finalUrl}`)
      update(d => ({ ...d, gallery: [media, ...d.gallery.filter(g => g.id !== d.cover_media_id)], cover_media_id: media.id }))
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const wp = draft.website_preview
  return <>
    <Section title="The website" hint="Start with the address: the name, description and icon can be read from the site.">
      <Field label="Website address" error={draft.website_url && !isValidHttpUrl(url) ? 'Enter a valid web address.' : undefined}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={draft.website_url} onChange={e => set({ website_url: e.target.value })} placeholder="client-site.com" inputMode="url" />
          <Button className="shrink-0" icon={<Wand2 size={16} />} loading={busy === 'fetch'} onClick={fill}>Fill in from the site</Button>
        </div>
      </Field>
      {err && <Alert tone="error">{err}</Alert>}
      {wp && (wp.title || wp.favicon) && <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
        {wp.favicon ? <img src={wp.favicon} alt="" className="h-9 w-9 rounded-lg bg-white p-1 ring-1 ring-slate-200" /> : <Globe size={20} className="text-slate-400" />}
        <div className="min-w-0"><p className="truncate font-semibold text-navy">{wp.title ?? wp.siteName}</p>{wp.description && <p className="line-clamp-1 text-xs text-slate-500">{wp.description}</p>}</div>
      </div>}
      {preview && <div className="flex flex-wrap gap-2">
        {preview.metadata.image && <Button size="sm" icon={<Download size={14} />} loading={busy === 'image'} onClick={() => importImg('image')}>Use the site's preview image</Button>}
        {server?.screenshot.configured && <Button size="sm" icon={<Camera size={14} />} loading={busy === 'shot'} onClick={() => importImg('shot')}>Capture a screenshot</Button>}
      </div>}
    </Section>
    <Section title="Screenshot" hint="Shown on the portfolio card. A real capture of the site; never a mock-up.">
      <ImageSlot draft={draft} update={update} label="Screenshot" />
    </Section>
    <Section title="Details">
      <Field label="Name" counter={[draft.title.length, 200]}><Input value={draft.title} onChange={e => set({ title: e.target.value })} placeholder="e.g. Apollos Portfolio" maxLength={200} /></Field>
      <Field label="Short description" hint="One or two sentences on the card. Required to publish." counter={[draft.short_description.length, 220]}><Textarea rows={3} value={draft.short_description} onChange={e => set({ short_description: e.target.value })} maxLength={600} /></Field>
      <SuggestField label="Status" hint="Say exactly where it stands (a prototype is never presented as delivered)." value={draft.project_type} onChange={v => set({ project_type: v })} options={STATUS_PRESETS} placeholder="e.g. Deployed · client website" />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Client" optional><Input value={draft.client_name} onChange={e => set({ client_name: e.target.value })} maxLength={120} /></Field>
        <Field label="Source code" optional><Input value={draft.github_url} onChange={e => set({ github_url: e.target.value })} placeholder="github.com/…" inputMode="url" /></Field>
      </div>
      <Field label="Technologies" optional hint="Press Enter after each one."><TagInput value={draft.technologies} onChange={v => set({ technologies: v })} placeholder="React, Tailwind CSS…" /></Field>
    </Section>
  </>
}

// ------------------------------------------------------------ competition / activity ----
function EventFields({ draft, set, update, categories }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; update: Upd; categories: { id: string; name: string }[] }) {
  const competition = draft.entry_type === 'competition'
  return <>
    <Section title={competition ? 'The competition' : 'The activity'}>
      <Field label={competition ? 'Name' : 'Title'} counter={[draft.title.length, 200]}>
        <Input value={draft.title} onChange={e => set({ title: e.target.value })} maxLength={200} placeholder={competition ? 'e.g. AI Innovation Challenge 2026 — XENA AI' : 'e.g. Introduction to AI workshop'} />
      </Field>
      {categories.length > 0 && <Field label="Type" optional><Chips label="Type" options={categories.map(c => ({ value: c.id, label: c.name }))} value={draft.category_id} onChange={v => set({ category_id: v || null })} /></Field>}
      {competition && <Field label="Result" hint="Be exact: participation ≠ selection ≠ finalist ≠ prize ≠ victory. Required to publish.">
        <div role="radiogroup" aria-label="Result" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {RESULTS.map(r => { const on = draft.result === r.value; return <button key={r.value} type="button" role="radio" aria-checked={on} onClick={() => set({ result: r.value })}
            className={`rounded-xl border p-3 text-left transition ${on ? 'border-royal bg-royal/5 ring-4 ring-royal/10' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
            <span className="flex items-center gap-1.5 text-sm font-bold text-navy">{(r.value === 'winner' || r.value === 'award') && <Star size={13} className="fill-amber-400 text-amber-400" />}{r.label}</span>
            <span className="mt-0.5 block text-xs text-slate-500">{r.hint}</span>
          </button> })}
        </div>
      </Field>}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Date" optional><Input type="date" value={draft.project_date} onChange={e => set({ project_date: e.target.value })} /></Field>
        <Field label="Place" optional><Input value={draft.location} onChange={e => set({ location: e.target.value })} placeholder="e.g. Buea, Cameroon or Online" maxLength={120} /></Field>
      </div>
    </Section>
    <Section title={competition ? 'What we presented' : 'What happened'}>
      <Field label="Short description" hint="Shown on the card. Required to publish." counter={[draft.short_description.length, 220]}>
        <Textarea rows={3} value={draft.short_description} onChange={e => set({ short_description: e.target.value })} maxLength={600} placeholder={competition ? 'The project, the pitch, what the team did…' : 'What it was about, who took part…'} />
      </Field>
      <Field label="Full story" optional hint="Separate paragraphs with a blank line."><Textarea rows={5} value={draft.full_description} onChange={e => set({ full_description: e.target.value })} /></Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={competition ? 'Project link' : 'Link'} optional><Input value={draft.website_url} onChange={e => set({ website_url: e.target.value })} placeholder="https://…" inputMode="url" /></Field>
        <Field label="Video link" optional><Input value={draft.video_url} onChange={e => set({ video_url: e.target.value })} placeholder="YouTube / Vimeo" inputMode="url" /></Field>
      </div>
    </Section>
    <Section title="Photos" hint="Real photos of the event. The ★ photo is the cover.">
      <MediaManager draft={draft} update={update} compact />
    </Section>
  </>
}

// ----------------------------------------------------------------------- preview ----
function LivePreview({ draft }: { draft: ProjectDraft }) {
  const { divisions, categories } = useAdmin()
  const p = toPublic(draft, divisions, categories)
  const label = draft.entry_type === 'visual' ? 'In the Graphic Design gallery' : draft.entry_type === 'video' ? 'In the Video Editing tab' : 'Portfolio card'
  return <Card className="p-4">
    <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
    <div className="pointer-events-none" aria-hidden>
      {draft.entry_type === 'visual'
        ? (p.cover?.url || p.cover_image_url ? <img src={p.cover?.url ?? p.cover_image_url!} alt="" className="w-full rounded-2xl shadow-sm ring-1 ring-black/5" /> : <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-400">No image yet</div>)
        : <ProjectCard p={p} source="live" compact />}
    </div>
    <p className="mt-3 text-xs text-slate-500">Published entries appear on <strong>/portfolio/{p.division.slug}</strong> immediately.</p>
  </Card>
}
