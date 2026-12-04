import { useEffect, useState } from 'react'
import { Mic, Square, Sparkles, Type, Wand2, FileText, AlignLeft, Search, Tags, Stethoscope, PenLine, RefreshCw, Check, X, Loader2 } from 'lucide-react'
import { useAdmin } from '../context'
import { aiRequest, friendlyError, type AiAction, type AiDraft, type ProjectDraft } from '../api'
import { useSpeech } from './useSpeech'
import { AiDraftReview } from './AiDraftReview'
import { aiContext } from './LinksStep'
import { Alert, Button, Card, Field, Input, Select, Textarea, useToast } from '../ui'

// ----------------------------------------------------------------- voice input ----
export function VoiceBrief({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [lang, setLang] = useState(() => (navigator.language?.startsWith('fr') ? 'fr-FR' : 'en-US'))
  const sp = useSpeech(lang)
  // Append each finalised phrase to whatever the admin already typed.
  const [base, setBase] = useState('')
  useEffect(() => { if (sp.listening) setBase(value) }, [sp.listening]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sp.transcript) onChange((base ? base.replace(/\s*$/, ' ') : '') + sp.transcript) }, [sp.transcript]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => { if (sp.listening) sp.stop(); else { sp.reset(); sp.start() } }
  return <div>
    <div className="relative">
      <Textarea rows={6} value={sp.listening && sp.interim ? `${value} ${sp.interim}` : value} readOnly={sp.listening} onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? 'Explain the project in your own words: what it is, who it is for, what users can do, what you built it with…'} className="pr-4" />
      {sp.listening && <span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Listening</span>}
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {sp.supported ? <>
        <button type="button" onClick={toggle} className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${sp.listening ? 'bg-red-600 text-white hover:bg-red-700' : 'grad-btn text-white shadow-sm shadow-royal/30 hover:brightness-110'}`} aria-pressed={sp.listening}>
          {sp.listening ? <><Square size={14} className="fill-current" />Stop recording</> : <><Mic size={16} />Describe by voice</>}
        </button>
        <Select aria-label="Speech language" value={lang} onChange={e => setLang(e.target.value)} disabled={sp.listening} className="!w-auto !py-2 text-xs"><option value="en-US">English</option><option value="fr-FR">Français</option></Select>
      </> : <p className="text-xs text-slate-500">Voice input isn't supported in this browser (try Chrome, Edge or Safari). You can type instead.</p>}
      {value && !sp.listening && <button type="button" onClick={() => onChange('')} className="text-xs font-semibold text-slate-500 hover:text-red-600">Clear</button>}
    </div>
    {sp.error && <Alert tone="error" className="mt-2">{sp.error}</Alert>}
  </div>
}

// ----------------------------------------------------------------- quick actions ----
type Suggestion = { action: AiAction; field?: string; result: any; at: number }
const QUICK: { action: AiAction; label: string; icon: typeof Type }[] = [
  { action: 'generate_title', label: 'Generate Title', icon: Type },
  { action: 'improve_description', label: 'Improve Description', icon: Wand2 },
  { action: 'short_description', label: 'Generate Short Description', icon: AlignLeft },
  { action: 'full_description', label: 'Generate Full Description', icon: FileText },
  { action: 'seo', label: 'Generate SEO Content', icon: Search },
  { action: 'suggest_categories', label: 'Suggest Categories', icon: Tags },
  { action: 'analyze_project', label: 'Analyze Project', icon: Stethoscope },
  { action: 'rewrite', label: 'Rewrite Professionally', icon: PenLine },
]
const FIELDS = [['full_description', 'Full description'], ['short_description', 'Short description'], ['problem_statement', 'Problem statement'], ['solution_overview', 'Solution overview'], ['title', 'Title']] as const

export function AiStep({ draft, set }: { draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void }) {
  const { divisions, categories, server } = useAdmin()
  const toast = useToast()
  const [brief, setBrief] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [full, setFull] = useState<{ draft: AiDraft; at: number } | null>(null)
  const [sugg, setSugg] = useState<Suggestion | null>(null)
  const [field, setField] = useState<string>('full_description')
  const configured = !!server?.ai.configured

  const run = async (action: AiAction, extra: { field?: string } = {}) => {
    if (busy) return
    setBusy(action); setErr('')
    try {
      const r = await aiRequest<any>({ action, brief: brief || undefined, ...extra, ...aiContext(draft, divisions, categories) })
      if (action === 'draft_from_brief') setFull({ draft: r.result, at: Date.now() })
      else setSugg({ action, field: extra.field, result: r.result, at: Date.now() })
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }

  return <div className="space-y-6">
    {!configured && <Alert tone="info">AI is not configured on the server{server ? '' : ' (or the server functions are not running)'}. Add <code>ANTHROPIC_API_KEY</code> to enable it. You can still write everything by hand.</Alert>}

    <Card className="p-5">
      <h3 className="flex items-center gap-2 font-bold text-navy"><Sparkles size={18} className="text-violet" />Describe the project, AI writes the entry</h3>
      <p className="mt-1 text-sm text-slate-500">Type or speak a few sentences. AI drafts the title, descriptions, problem, solution, features, category and SEO. It only uses facts you give it, and you review everything before it's applied. Nothing is published automatically.</p>
      <div className="mt-4"><VoiceBrief value={brief} onChange={setBrief} /></div>
      <Button className="mt-4" variant="primary" disabled={!configured || (!brief.trim() && !draft.title)} loading={busy === 'draft_from_brief'} onClick={() => run('draft_from_brief')} icon={<Sparkles size={16} />}>Generate full draft</Button>
    </Card>
    {busy === 'draft_from_brief' && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Writing your draft…</p>}
    {full && <AiDraftReview key={full.at} origin="brief" draft={full.draft} current={draft} divisions={divisions} categories={categories} onApply={p => { set(p); setFull(null); toast('success', 'Applied to the project. Nothing is published until you choose to.') }} />}

    <Card className="p-5">
      <h3 className="font-bold text-navy">AI actions</h3>
      <p className="mt-1 text-sm text-slate-500">Work on one part at a time using the information already in the project.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {QUICK.map(q => <button key={q.action} type="button" disabled={!configured || !!busy} onClick={() => run(q.action, q.action === 'rewrite' ? { field } : {})}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm font-semibold text-navy transition hover:border-royal/50 hover:bg-royal/[0.03] disabled:cursor-not-allowed disabled:opacity-50">
          {busy === q.action ? <Loader2 size={16} className="shrink-0 animate-spin text-royal" /> : <q.icon size={16} className="shrink-0 text-royal" />}{q.label}
        </button>)}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><span>"Rewrite Professionally" applies to:</span><Select value={field} onChange={e => setField(e.target.value)} className="!w-auto !py-1.5 text-xs">{FIELDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
      {err && <Alert tone="error" className="mt-4">{err}</Alert>}
      {sugg && <SuggestionCard key={sugg.at} s={sugg} draft={draft} set={set} onClose={() => setSugg(null)} onRegenerate={() => run(sugg.action, sugg.field ? { field: sugg.field } : {})} busy={!!busy} />}
    </Card>

    <Card className="space-y-4 p-5">
      <h3 className="font-bold text-navy">Search engine content</h3>
      <Field label="SEO title" optional counter={[draft.seo_title.length, 60]} hint="Shown as the browser tab and search result title. ~60 characters."><Input value={draft.seo_title} onChange={e => set({ seo_title: e.target.value })} maxLength={120} /></Field>
      <Field label="SEO description" optional counter={[draft.seo_description.length, 155]} hint="Shown under the title in search results. ~155 characters."><Textarea rows={2} value={draft.seo_description} onChange={e => set({ seo_description: e.target.value })} maxLength={320} /></Field>
    </Card>
  </div>
}

function SuggestionCard({ s, draft, set, onClose, onRegenerate, busy }: { s: Suggestion; draft: ProjectDraft; set: (p: Partial<ProjectDraft>) => void; onClose: () => void; onRegenerate: () => void; busy: boolean }) {
  const { divisions, categories } = useAdmin()
  const toast = useToast()
  const target = s.action === 'short_description' ? 'short_description' : s.action === 'full_description' || s.action === 'improve_description' ? (s.action === 'improve_description' && !draft.full_description ? 'short_description' : 'full_description') : s.field ?? 'full_description'
  const [text, setText] = useState<string>(s.result?.text ?? '')
  const [seo, setSeo] = useState({ seo_title: s.result?.seo_title ?? '', seo_description: s.result?.seo_description ?? '' })
  const done = (msg = 'Applied.') => { toast('success', msg); onClose() }
  const shell = (children: React.ReactNode, apply?: () => void) => <div className="mt-4 rounded-xl border border-violet/20 bg-violet/[0.03] p-4">
    <div className="mb-3 flex items-center justify-between"><span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/15">AI suggestion — edit before applying</span>
      <button onClick={onClose} aria-label="Dismiss suggestion" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={16} /></button></div>
    {children}
    <div className="mt-3 flex flex-wrap justify-end gap-2"><Button size="sm" onClick={onRegenerate} loading={busy} icon={<RefreshCw size={14} />}>Regenerate</Button>{apply && <Button size="sm" variant="primary" onClick={apply} icon={<Check size={14} />}>Apply</Button>}</div>
  </div>

  if (s.action === 'generate_title') return shell(<div className="space-y-2">{(s.result.titles as string[]).map(t => <button key={t} onClick={() => { set({ title: t, ...(draft.slugTouched ? {} : { slug: '' }) }); done('Title applied.') }} className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-navy hover:border-royal">{t}</button>)}<p className="text-xs text-slate-500">Click a title to use it.</p></div>)
  if (s.action === 'seo') return shell(<div className="space-y-3">
    <Field label="SEO title" counter={[seo.seo_title.length, 60]}><Input value={seo.seo_title} onChange={e => setSeo(x => ({ ...x, seo_title: e.target.value }))} /></Field>
    <Field label="SEO description" counter={[seo.seo_description.length, 155]}><Textarea rows={2} value={seo.seo_description} onChange={e => setSeo(x => ({ ...x, seo_description: e.target.value }))} /></Field>
  </div>, () => { set(seo); done('SEO content applied.') })
  if (s.action === 'suggest_categories') return shell(<ul className="space-y-2">{(s.result.suggestions as { division: string; category_slug: string; reason: string }[]).map((x, i) => {
    const d = divisions.find(v => v.slug === x.division), c = categories.find(v => v.slug === x.category_slug && v.division_id === d?.id)
    return <li key={i} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
      <div><p className="font-semibold text-navy">{d?.name ?? x.division}{c ? ` / ${c.name}` : ''}</p><p className="text-xs text-slate-500">{x.reason}</p></div>
      <Button size="sm" disabled={!d} onClick={() => { set({ division_id: d!.id, category_id: c?.id ?? null }); done('Category applied.') }}>Use</Button>
    </li>
  })}</ul>)
  if (s.action === 'analyze_project') {
    const a = s.result as { summary: string; strengths: string[]; missing_information: string[]; suggestions: string[] }
    return shell(<div className="space-y-3 text-sm">
      <p className="text-navy">{a.summary}</p>
      {[['Strengths', a.strengths], ['Missing information', a.missing_information], ['Suggestions', a.suggestions]].map(([h, list]) => (list as string[]).length > 0 && <div key={h as string}><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{h as string}</p><ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600">{(list as string[]).map(x => <li key={x}>{x}</li>)}</ul></div>)}
    </div>)
  }
  const label = FIELDS.find(f => f[0] === target)?.[1] ?? target
  return shell(<Field label={`Suggested ${label.toLowerCase()}`}>{target === 'title' ? <Input value={text} onChange={e => setText(e.target.value)} /> : <Textarea rows={target === 'full_description' ? 8 : 3} value={text} onChange={e => setText(e.target.value)} />}</Field>,
    () => { set({ [target]: text } as Partial<ProjectDraft>); done(`${label} updated.`) })
}
