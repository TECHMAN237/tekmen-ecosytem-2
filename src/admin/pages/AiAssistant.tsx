import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Mic, FileText, CheckCircle2, History } from 'lucide-react'
import { useAdmin } from '../context'
import { aiRequest, emptyDraft, friendlyError, slugify, type AiDraft, type ProjectDraft } from '../api'
import { sb } from '../supabase'
import { VoiceBrief } from '../editor/AiStep'
import { AiDraftReview } from '../editor/AiDraftReview'
import { aiContext } from '../editor/LinksStep'
import { Alert, Button, Card, Field, Select, timeAgo } from '../ui'

type Hist = { id: string; action: string; created_at: string; model: string | null; output: { title?: string } | null }

export default function AiAssistantPage() {
  const { divisions, categories, server, serverError } = useAdmin()
  const navigate = useNavigate()
  const [division, setDivision] = useState('')
  const [brief, setBrief] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState<{ draft: AiDraft; at: number } | null>(null)
  const [hist, setHist] = useState<Hist[]>([])
  useEffect(() => { sb().from('ai_generation_history').select('id,action,created_at,model,output').order('created_at', { ascending: false }).limit(8).then(({ data }) => setHist((data ?? []) as Hist[])) }, [result])

  const base: ProjectDraft = { ...emptyDraft(division) }
  const generate = async () => {
    setBusy(true); setErr(''); setResult(null)
    try { const r = await aiRequest<AiDraft>({ action: 'draft_from_brief', brief, ...aiContext(base, divisions, categories) }); setResult({ draft: r.result, at: Date.now() }) }
    catch (e) { setErr(friendlyError(e)) } finally { setBusy(false) }
  }
  const openInEditor = (patch: Partial<ProjectDraft>) => {
    const draft = { ...base, ...patch }
    navigate('/admin/project/new', { state: { draft: { ...draft, slug: slugify(draft.title) }, step: 0 } })
  }

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-extrabold text-navy">AI Content Assistant</h1><p className="mt-1 text-sm text-slate-500">Explain a project out loud or in a few lines. The assistant prepares the whole project form for you to review. Nothing is saved or published until you decide.</p></div>
    {(serverError || (server && !server.ai.configured)) && <Alert tone="info">{serverError ? `Server functions unavailable: ${serverError}` : <>AI is not configured. Set <code>ANTHROPIC_API_KEY</code> on the server (see Website Settings → Integrations).</>}</Alert>}

    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <Card className="space-y-5 p-5">
        <Field label="Division" optional hint="Leave empty and the assistant will suggest one.">
          <Select value={division} onChange={e => setDivision(e.target.value)}><option value="">Let AI suggest</option>{divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
        </Field>
        <Field label="Describe the project"><VoiceBrief value={brief} onChange={setBrief} placeholder='e.g. "This project is a web application we developed to help students find affordable accommodation. Users can search by city, neighborhood, budget and property type. Property owners can publish their houses."' /></Field>
        <Button variant="primary" loading={busy} disabled={!brief.trim() || !server?.ai.configured} onClick={generate} icon={<Sparkles size={16} />}>Prepare project</Button>
        {err && <Alert tone="error">{err}</Alert>}
      </Card>
      <div className="space-y-6">
        <Card className="p-5">
          <p className="font-bold text-navy">How it works</p>
          <ol className="mt-3 space-y-3 text-sm text-slate-600">
            {[[Mic, 'Press "Describe by voice" and talk naturally, or type.'], [Sparkles, 'AI identifies the purpose, writes the title, descriptions and features, suggests a category and pulls out the technologies you mentioned.'], [CheckCircle2, 'Tick what you want to keep, edit anything, then continue in the editor to add images and publish.']].map(([I, t], i) =>
              <li key={i} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-royal/10 text-royal">{(() => { const Icon = I as typeof Mic; return <Icon size={16} /> })()}</span><span>{t as string}</span></li>)}
          </ol>
          <p className="mt-4 text-xs text-slate-500">Voice is transcribed by your browser's speech service (Chrome, Edge, Safari). The AI never invents clients, results or technologies; missing facts are listed as questions instead.</p>
        </Card>
        {hist.length > 0 && <Card className="p-5"><p className="flex items-center gap-2 font-bold text-navy"><History size={16} />Recent AI generations</p>
          <ul className="mt-3 space-y-2 text-sm">{hist.map(h => <li key={h.id} className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><FileText size={14} className="shrink-0 text-slate-400" /><span className="truncate">{h.output?.title ?? h.action.replace(/_/g, ' ')}</span></span><span className="shrink-0 text-xs text-slate-400">{timeAgo(h.created_at)}</span></li>)}</ul>
        </Card>}
      </div>
    </div>
    {result && <AiDraftReview key={result.at} origin="brief" draft={result.draft} current={base} divisions={divisions} categories={categories} onApply={openInEditor} />}
    {result && <p className="text-sm text-slate-500">"Apply selected" opens the project editor with these fields filled in, ready for images and links.</p>}
  </div>
}
