import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Info, Image as ImageIcon, Link2, Sparkles, Eye, Check, ArrowLeft, ArrowRight, Zap, ListChecks, ExternalLink, Save, Send, EyeOff } from 'lucide-react'
import { useAdmin } from '../context'
import { DEFAULT_TYPE, emptyDraft, friendlyError, getProject, saveProject, slugify, TYPE_DIVISION, validateDraft, type ProjectDraft, type Status } from '../api'
import { Alert, Button, Card, Chips, Field, Input, Select, Spinner, StatusBadge, TagInput, Textarea, Toggle, useConfirm, useToast } from '../ui'
import { STATUS_PRESETS } from '../types'
import { MediaManager } from './MediaManager'
import { LinksStep } from './LinksStep'
import { AiStep } from './AiStep'
import { PreviewStep } from './PreviewStep'

const STEPS = [
  { key: 'info', label: 'Project Information', icon: Info },
  { key: 'media', label: 'Media & Visuals', icon: ImageIcon },
  { key: 'links', label: 'Links & Resources', icon: Link2 },
  { key: 'ai', label: 'AI Enhancement', icon: Sparkles },
  { key: 'preview', label: 'Preview & Publish', icon: Eye },
] as const

export default function ProjectEditor() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { divisions } = useAdmin()
  const toast = useToast(); const confirm = useConfirm()

  const prefill = (location.state as { draft?: Partial<ProjectDraft>; step?: number } | null)
  // Innovation Solutions by default: this full editor is made for technology projects (case studies).
  const initialSlug = (divisions.find(d => d.slug === params.get('division')) ?? divisions.find(d => d.slug === 'innovation'))?.slug
  const initialDivision = divisions.find(d => d.slug === initialSlug)?.id ?? ''
  const initialType = initialSlug ? DEFAULT_TYPE[initialSlug] : 'product'
  const [draft, setDraft] = useState<ProjectDraft | null>(() => {
    if (id) return null
    const d = { ...emptyDraft(initialDivision, initialType), ...(prefill?.draft ?? {}) }
    const slug = divisions.find(x => x.id === d.division_id)?.slug
    return slug && TYPE_DIVISION[d.entry_type] !== slug ? { ...d, entry_type: DEFAULT_TYPE[slug] } : d
  })
  const [saved, setSaved] = useState<string>(() => JSON.stringify(id ? null : emptyDraft(initialDivision, initialType)))
  const [loadErr, setLoadErr] = useState('')
  const [step, setStep] = useState(prefill?.step ?? 0)
  const [saving, setSaving] = useState<null | 'draft' | 'publish' | 'unpublish' | 'save'>(null)
  const savingRef = useRef(false)
  const [errors, setErrors] = useState<string[]>([])
  const quick = params.get('mode') === 'quick' && !id

  useEffect(() => {
    if (!id) return
    let alive = true
    getProject(id).then(d => { if (alive) { setDraft(d); setSaved(JSON.stringify(d)) } }).catch(e => alive && setLoadErr(friendlyError(e)))
    return () => { alive = false }
  }, [id])

  const update = useCallback((fn: (d: ProjectDraft) => ProjectDraft) => setDraft(d => (d ? fn(d) : d)), [])
  const set = useCallback((p: Partial<ProjectDraft>) => update(d => {
    const n = { ...d, ...p }
    if ('title' in p && !n.slugTouched) n.slug = slugify(n.title)
    if ('division_id' in p && p.division_id !== d.division_id && !('category_id' in p)) n.category_id = null
    if ('division_id' in p && p.division_id !== d.division_id) {
      // each branch publishes its own kind of entry (the database checks it too)
      const slug = divisions.find(x => x.id === p.division_id)?.slug
      if (slug && TYPE_DIVISION[n.entry_type] !== slug) n.entry_type = DEFAULT_TYPE[slug]
    }
    return n
  }), [update, divisions])

  const dirty = !!draft && JSON.stringify(draft) !== saved && !(!draft.id && !draft.title && !draft.gallery.length && !draft.short_description)
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const save = async (kind: 'draft' | 'publish' | 'unpublish' | 'save') => {
    if (!draft || savingRef.current) return // duplicate-submission guard
    const status: Status = kind === 'publish' ? 'published' : kind === 'unpublish' || kind === 'draft' ? 'draft' : draft.status
    const next = { ...draft, status, slug: draft.slug || slugify(draft.title) }
    const errs = validateDraft(next, status === 'published')
    setErrors(errs)
    if (errs.length) { toast('error', errs[0]); return }
    if (kind === 'publish' && !draft.id && !(await confirm({ title: 'Publish this project?', confirm: 'Publish now', body: 'It will appear on the public website immediately. You can unpublish it at any time.' }))) return
    savingRef.current = true; setSaving(kind)
    try {
      const newId = await saveProject(next)
      const fresh = await getProject(newId) // reload: the database may adjust slug, timestamps
      setDraft(fresh); setSaved(JSON.stringify(fresh)); setErrors([])
      toast('success', kind === 'publish' ? 'Published! It is now live on the website.' : kind === 'unpublish' ? 'Unpublished. The project is hidden but kept as a draft.' : status === 'published' ? 'Changes are live on the website.' : 'Draft saved.')
      if (!id) navigate(`/admin/project/${newId}`, { replace: true, state: { step } })
    } catch (e) { toast('error', friendlyError(e)) }
    finally { savingRef.current = false; setSaving(null) }
  }
  const cancel = async () => {
    if (dirty && !(await confirm({ title: 'Discard unsaved changes?', danger: true, confirm: 'Discard', body: 'Your changes since the last save will be lost. Uploaded files stay in the Media Library.' }))) return
    navigate(-1)
  }

  if (loadErr) return <Alert tone="error">{loadErr}</Alert>
  if (!draft) return <Spinner label="Loading project…" />

  const isPublished = draft.status === 'published' && !!draft.id && JSON.parse(saved)?.status === 'published'
  const actions = <div className="flex flex-wrap items-center justify-end gap-2">
    <Button variant="ghost" onClick={cancel}>Cancel</Button>
    {!quick && step !== 4 && <span className="hidden sm:block"><Button icon={<Eye size={16} />} onClick={() => setStep(4)}>Preview</Button></span>}
    {isPublished ? <>
      <Button icon={<EyeOff size={16} />} loading={saving === 'unpublish'} disabled={!!saving} onClick={() => save('unpublish')}>Unpublish</Button>
      <Button variant="primary" icon={<Save size={16} />} loading={saving === 'save'} disabled={!!saving || !dirty} onClick={() => save('save')}>{dirty ? 'Update live project' : 'Saved'}</Button>
    </> : <>
      <Button icon={<Save size={16} />} loading={saving === 'draft'} disabled={!!saving} onClick={() => save('draft')}>Save Draft</Button>
      <Button variant="primary" icon={<Send size={16} />} loading={saving === 'publish'} disabled={!!saving} onClick={() => save('publish')}>Publish</Button>
    </>}
  </div>

  return <div className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><h1 className="truncate text-2xl font-extrabold text-navy">{draft.id ? draft.title || 'Untitled project' : quick ? 'Quick add' : 'Add a project'}</h1>{draft.id && <StatusBadge status={JSON.parse(saved)?.status ?? draft.status} />}{dirty && <span className="text-xs font-semibold text-amber-600">Unsaved changes</span>}</div>
        <p className="mt-1 text-sm text-slate-500">{quick ? 'Title, division, image and a short description. That is all a simple project needs.' : 'Fill what you have; every field except the title and division is optional. You can move between steps freely without losing anything.'}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        {isPublished && <a href={`/portfolio/project/${draft.slug}`} target="_blank" rel="noopener"><Button size="sm" icon={<ExternalLink size={14} />}>View live</Button></a>}
        {!draft.id && <Button size="sm" variant="subtle" icon={quick ? <ListChecks size={14} /> : <Zap size={14} />} onClick={() => { const n = new URLSearchParams(params); if (quick) n.delete('mode'); else n.set('mode', 'quick'); setParams(n, { replace: true, state: location.state }) }}>{quick ? 'Switch to full editor' : 'Quick add mode'}</Button>}
      </div>
    </div>
    {draft.is_legacy_static && <Alert tone="info">This project is also built into the compiled {divisions.find(d => d.id === draft.division_id)?.name} site. Changes here update the hub portfolio (<code>/portfolio</code>); the compiled sister site keeps its own copy until it is rebuilt from source.</Alert>}
    {errors.length > 0 && <Alert tone="error"><ul className="list-disc pl-4">{errors.map(e => <li key={e}>{e}</li>)}</ul></Alert>}

    {quick ? <QuickForm draft={draft} set={set} update={update} /> : <>
      <nav aria-label="Steps" className="overflow-x-auto"><ol className="flex min-w-max gap-2">
        {STEPS.map((s, i) => <li key={s.key}><button type="button" onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined}
          className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${step === i ? 'bg-navy text-white shadow-md' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-navy hover:ring-slate-300'}`}>
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${step === i ? 'grad-btn' : 'bg-slate-100'}`}>{i + 1}</span><s.icon size={15} className="hidden sm:block" />{s.label}
        </button></li>)}
      </ol></nav>
      {step === 0 && <InfoStep draft={draft} set={set} />}
      {step === 1 && <Card className="p-5"><MediaManager draft={draft} update={update} /></Card>}
      {step === 2 && <LinksStep draft={draft} update={update} set={set} />}
      {step === 3 && <AiStep draft={draft} set={set} />}
      {step === 4 && <PreviewStep draft={draft} />}
      <div className="flex justify-between">
        <Button disabled={step === 0} onClick={() => setStep(s => s - 1)} icon={<ArrowLeft size={16} />}>Back</Button>
        {step < 4 && <Button variant="subtle" onClick={() => setStep(s => s + 1)}>Next: {STEPS[step + 1].label}<ArrowRight size={16} /></Button>}
      </div>
    </>}

    <div className="sticky bottom-0 z-20 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">{actions}</div>
  </div>
}

function DivisionPicker({ draft, set }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void }) {
  const { divisions, categories } = useAdmin()
  const cats = useMemo(() => categories.filter(c => c.division_id === draft.division_id && (c.is_active || c.id === draft.category_id)), [categories, draft.division_id, draft.category_id])
  return <div className="space-y-4">
    <Field label="Business division">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" role="radiogroup" aria-label="Business division">
        {divisions.map(d => <button key={d.id} type="button" role="radio" aria-checked={draft.division_id === d.id} onClick={() => set({ division_id: d.id })}
          className={`rounded-xl border p-3 text-left transition ${draft.division_id === d.id ? 'border-royal bg-royal/5 ring-4 ring-royal/10' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
          <span className="flex items-center justify-between"><span className="text-sm font-bold text-navy">{d.name.replace('TEKMEN Revolution ', '').replace('TEKMEN ', '')}</span>{draft.division_id === d.id && <Check size={16} className="text-royal" />}</span>
          <span className="mt-0.5 block text-xs text-slate-500">{d.tagline}</span>
        </button>)}
      </div>
    </Field>
    <Field label="Category" optional hint={draft.division_id ? 'Categories can be edited in Website Settings.' : 'Choose a division first.'}>
      <Select value={draft.category_id ?? ''} onChange={e => set({ category_id: e.target.value || null })} disabled={!draft.division_id}>
        <option value="">No category</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
    </Field>
  </div>
}

function InfoStep({ draft, set }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void }) {
  return <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
    <Card className="space-y-5 p-5">
      <DivisionPicker draft={draft} set={set} />
      <Field label="Project title" htmlFor="title" counter={[draft.title.length, 200]}><Input id="title" value={draft.title} onChange={e => set({ title: e.target.value })} placeholder="e.g. Fako Land & Property" maxLength={200} /></Field>
      <Field label="Short description" optional counter={[draft.short_description.length, 220]} hint="One or two sentences shown on portfolio cards. Required to publish."><Textarea rows={2} value={draft.short_description} onChange={e => set({ short_description: e.target.value })} maxLength={600} /></Field>
      <Field label="Full description" optional hint="Separate paragraphs with a blank line."><Textarea rows={7} value={draft.full_description} onChange={e => set({ full_description: e.target.value })} /></Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Problem statement" optional><Textarea rows={3} value={draft.problem_statement} onChange={e => set({ problem_statement: e.target.value })} /></Field>
        <Field label="Solution overview" optional><Textarea rows={3} value={draft.solution_overview} onChange={e => set({ solution_overview: e.target.value })} /></Field>
      </div>
      <Field label="Key features" optional hint="Press Enter after each feature."><TagInput value={draft.key_features} onChange={v => set({ key_features: v })} placeholder="e.g. Search by city and budget" max={20} /></Field>
      <Field label="Technologies used" optional hint="Press Enter or comma after each one."><TagInput value={draft.technologies} onChange={v => set({ technologies: v })} placeholder="React, Supabase, Figma…" /></Field>
    </Card>
    <div className="space-y-6">
      <Card className="space-y-4 p-5">
        <Field label="Status" optional hint="Where the project really stands: a prototype is never presented as a finished product.">
          <Chips label="Status" options={[...STATUS_PRESETS, ...(draft.project_type && !STATUS_PRESETS.includes(draft.project_type) ? [draft.project_type] : [])].map(s => ({ value: s, label: s }))} value={draft.project_type} onChange={v => set({ project_type: v })} />
          <Input className="mt-2" value={draft.project_type} onChange={e => set({ project_type: e.target.value })} placeholder="e.g. Prototype · front-end demo" maxLength={80} />
        </Field>
        <Field label="Client name" optional><Input value={draft.client_name} onChange={e => set({ client_name: e.target.value })} maxLength={120} /></Field>
        <Field label="Project date" optional><Input type="date" value={draft.project_date} onChange={e => set({ project_date: e.target.value })} /></Field>
        <Field label="URL slug" hint={`/portfolio/project/${draft.slug || '…'}`}><Input value={draft.slug} onChange={e => set({ slug: slugify(e.target.value), slugTouched: true })} /></Field>
      </Card>
      <Card className="space-y-4 p-5">
        <Toggle checked={draft.is_featured} onChange={v => set({ is_featured: v })} label="Featured project" hint="Shown first, including on the homepage." />
        <Field label="Display order" hint="Lower numbers appear first."><Input type="number" min={-999} max={9999} value={draft.display_order} onChange={e => set({ display_order: Number(e.target.value) || 0 })} /></Field>
      </Card>
    </div>
  </div>
}

function QuickForm({ draft, set, update }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; update: (fn: (d: ProjectDraft) => ProjectDraft) => void }) {
  return <div className="grid gap-6 lg:grid-cols-2">
    <Card className="space-y-5 p-5">
      <DivisionPicker draft={draft} set={set} />
      <Field label="Project title" counter={[draft.title.length, 200]}><Input value={draft.title} onChange={e => set({ title: e.target.value })} maxLength={200} /></Field>
      <Field label="Short description" counter={[draft.short_description.length, 220]}><Textarea rows={3} value={draft.short_description} onChange={e => set({ short_description: e.target.value })} maxLength={600} /></Field>
    </Card>
    <Card className="p-5"><p className="mb-3 text-sm font-semibold text-navy">Image or video</p><MediaManager draft={draft} update={update} compact /></Card>
  </div>
}
