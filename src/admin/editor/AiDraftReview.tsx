// Shows an AI-generated draft next to the current values. Nothing is applied until the
// administrator ticks the fields they want and presses "Apply selected".
import { useMemo, useState } from 'react'
import { Check, HelpCircle, Quote, Sparkles } from 'lucide-react'
import type { AiDraft, Category, Division, ProjectDraft } from '../api'
import { Button, Textarea } from '../ui'

type Row = { key: string; label: string; current: string; suggested: string; multiline?: boolean }

export function AiDraftReview({ draft, current, divisions, categories, onApply, origin }: {
  draft: AiDraft; current: ProjectDraft; divisions: Division[]; categories: Category[]
  onApply: (patch: Partial<ProjectDraft>) => void; origin: 'brief' | 'website'
}) {
  const div = divisions.find(d => d.slug === draft.suggested_division)
  const cat = categories.find(c => c.slug === draft.suggested_category && (!div || c.division_id === div.id))
  const curDiv = divisions.find(d => d.id === current.division_id)
  const curCat = categories.find(c => c.id === current.category_id)
  const rows: Row[] = useMemo(() => [
    { key: 'title', label: 'Title', current: current.title, suggested: draft.title },
    { key: 'short_description', label: 'Short description', current: current.short_description, suggested: draft.short_description, multiline: true },
    { key: 'full_description', label: 'Full description', current: current.full_description, suggested: draft.full_description, multiline: true },
    { key: 'problem_statement', label: 'Problem statement', current: current.problem_statement, suggested: draft.problem_statement ?? '', multiline: true },
    { key: 'solution_overview', label: 'Solution overview', current: current.solution_overview, suggested: draft.solution_overview ?? '', multiline: true },
    { key: 'key_features', label: 'Key features (one per line)', current: current.key_features.join('\n'), suggested: draft.key_features.join('\n'), multiline: true },
    { key: 'technologies', label: 'Technologies (only those you mentioned)', current: current.technologies.join(', '), suggested: draft.technologies.join(', ') },
    { key: 'category', label: 'Division / category', current: [curDiv?.name, curCat?.name].filter(Boolean).join(' / '), suggested: [div?.name, cat?.name].filter(Boolean).join(' / ') },
    { key: 'project_type', label: 'Project type', current: current.project_type, suggested: draft.project_type ?? '' },
    { key: 'client_name', label: 'Client', current: current.client_name, suggested: draft.client_name ?? '' },
    { key: 'seo_title', label: 'SEO title', current: current.seo_title, suggested: draft.seo_title },
    { key: 'seo_description', label: 'SEO description', current: current.seo_description, suggested: draft.seo_description, multiline: true },
  ].filter(r => r.suggested.trim() && r.suggested.trim() !== r.current.trim()), [draft, current, div, cat, curDiv, curCat])

  // Pre-select only fields that are currently empty, so existing work is never overwritten silently.
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(rows.map(r => [r.key, !r.current.trim()])))
  const [edits, setEdits] = useState<Record<string, string>>({})
  const val = (r: Row) => edits[r.key] ?? r.suggested

  const apply = () => {
    const p: Partial<ProjectDraft> = {}
    for (const r of rows) {
      if (!picked[r.key]) continue
      const v = val(r).trim()
      if (r.key === 'key_features') p.key_features = v.split('\n').map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
      else if (r.key === 'technologies') p.technologies = Array.from(new Set(v.split(',').map(s => s.trim()).filter(Boolean)))
      else if (r.key === 'category') { if (div) { p.division_id = div.id; p.category_id = cat?.id ?? null } }
      else (p as Record<string, string>)[r.key] = v
    }
    if (p.title && !current.slugTouched) p.slug = ''
    onApply(p)
  }
  const count = rows.filter(r => picked[r.key]).length

  return <div className="rounded-2xl border border-violet/20 bg-gradient-to-b from-violet/[0.04] to-transparent">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet/10 px-4 py-3">
      <p className="flex items-center gap-2 text-sm font-bold text-navy"><Sparkles size={16} className="text-violet" />AI suggestions — review before applying</p>
      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/15">AI-generated · not published</span>
    </div>
    {rows.length === 0 ? <p className="p-4 text-sm text-slate-500">The suggestions match what you already have.</p> :
      <ul className="divide-y divide-slate-100">{rows.map(r => <li key={r.key} className="grid gap-2 px-4 py-3 md:grid-cols-[180px_1fr]">
        <label className="flex items-start gap-2 text-sm font-semibold text-navy">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#315FEA]" checked={!!picked[r.key]} onChange={e => setPicked(x => ({ ...x, [r.key]: e.target.checked }))} />{r.label}
        </label>
        <div className="min-w-0 space-y-1.5">
          {r.key === 'category' || !r.multiline
            ? <input value={val(r)} readOnly={r.key === 'category'} onChange={e => setEdits(x => ({ ...x, [r.key]: e.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-royal" />
            : <Textarea value={val(r)} onChange={e => setEdits(x => ({ ...x, [r.key]: e.target.value }))} rows={r.key === 'full_description' ? 6 : 3} className="!min-h-0" />}
          {r.current.trim() && <p className="line-clamp-2 text-xs text-slate-400">Current: {r.current}</p>}
        </div>
      </li>)}</ul>}
    {draft.missing_information.length > 0 && <div className="border-t border-slate-100 px-4 py-3">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><HelpCircle size={14} />Information that would strengthen this entry</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{draft.missing_information.map(q => <li key={q}>{q}</li>)}</ul>
    </div>}
    {origin === 'website' && draft.evidence.length > 0 && <details className="border-t border-slate-100 px-4 py-3">
      <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-slate-500">Where each fact comes from on the website ({draft.evidence.length})</summary>
      <ul className="mt-2 space-y-2">{draft.evidence.map((e, i) => <li key={i} className="text-sm"><p className="text-navy">{e.claim}</p><p className="mt-0.5 flex gap-1.5 text-xs italic text-slate-500"><Quote size={12} className="mt-0.5 shrink-0" />{e.source_quote}</p></li>)}</ul>
    </details>}
    {rows.length > 0 && <div className="flex justify-end border-t border-slate-100 px-4 py-3"><Button variant="primary" disabled={!count} onClick={apply} icon={<Check size={16} />}>Apply selected ({count})</Button></div>}
  </div>
}
