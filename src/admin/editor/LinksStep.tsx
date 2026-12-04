import { useState } from 'react'
import { Globe, Download, Camera, Sparkles, ExternalLink, Github, MonitorPlay, Loader2, Wand2 } from 'lucide-react'
import { useAdmin } from '../context'
import { aiRequest, fetchSitePreview, friendlyError, importRemoteImage, isValidHttpUrl, normalizeUrlInput, type AiDraft, type ProjectDraft, type SitePreviewResult } from '../api'
import { addToGallery } from './MediaManager'
import { AiDraftReview } from './AiDraftReview'
import { Alert, Button, Card, Field, Input, Textarea, useToast } from '../ui'

type Upd = (fn: (d: ProjectDraft) => ProjectDraft) => void

export function aiContext(d: ProjectDraft, divisions: { id: string; slug: string }[], categories: { id: string; slug: string; name: string; division_id: string }[]) {
  return {
    project: {
      title: d.title, short_description: d.short_description, full_description: d.full_description, problem_statement: d.problem_statement,
      solution_overview: d.solution_overview, key_features: d.key_features, technologies: d.technologies, project_type: d.project_type,
      client_name: d.client_name, website_url: d.website_url, division: divisions.find(x => x.id === d.division_id)?.slug ?? '',
      category: categories.find(c => c.id === d.category_id)?.name ?? '',
    },
    categories: categories.map(c => ({ division: divisions.find(x => x.id === c.division_id)?.slug ?? '', slug: c.slug, name: c.name })),
    project_id: d.id,
  }
}

export function LinksStep({ draft, update, set }: { draft: ProjectDraft; update: Upd; set: (p: Partial<ProjectDraft>) => void }) {
  const { divisions, categories, server } = useAdmin()
  const toast = useToast()
  const [preview, setPreview] = useState<SitePreviewResult | null>(null)
  const [busy, setBusy] = useState<'fetch' | 'image' | 'shot' | 'ai' | null>(null)
  const [err, setErr] = useState('')
  const [ai, setAi] = useState<{ draft: AiDraft; at: number } | null>(null)
  const urlErr = draft.website_url && !isValidHttpUrl(normalizeUrlInput(draft.website_url)) ? 'Enter a valid web address.' : undefined

  const fetchIt = async () => {
    const url = normalizeUrlInput(draft.website_url)
    if (!url || !isValidHttpUrl(url)) return setErr('Enter a valid website URL first.')
    setBusy('fetch'); setErr(''); setAi(null)
    try {
      const r = await fetchSitePreview(url)
      setPreview(r)
      const m = r.metadata
      set({ website_url: url, website_preview: { title: m.title, description: m.description, siteName: m.siteName, image: m.image, favicon: m.favicon, fetchedAt: r.fetchedAt, finalUrl: r.finalUrl } })
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const importImg = async (mode: 'image' | 'shot') => {
    const m = preview?.metadata; if (!m) return
    setBusy(mode); setErr('')
    try {
      const media = mode === 'image'
        ? await importRemoteImage('image', m.image!, 'website_preview', m.imageAlt ?? `${m.title ?? 'Website'} preview`)
        : await importRemoteImage('screenshot', preview!.finalUrl, 'screenshot', `Screenshot of ${m.title ?? preview!.finalUrl}`)
      update(d => ({ ...addToGallery(d, [media]), cover_media_id: media.id }))
      toast('success', mode === 'image' ? 'Website preview image saved and set as cover. You can replace it in Media.' : 'Screenshot captured and set as cover.')
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const analyze = async () => {
    const m = preview?.metadata; if (!m) return
    setBusy('ai'); setErr('')
    try {
      const r = await aiRequest<AiDraft>({ action: 'analyze_website', ...aiContext(draft, divisions, categories), website: { url: m.url, title: m.title, description: m.description, siteName: m.siteName, headings: m.headings, textExcerpt: m.textExcerpt } })
      setAi({ draft: r.result, at: Date.now() })
    } catch (e) { setErr(friendlyError(e)) } finally { setBusy(null) }
  }
  const fillFromSite = () => {
    const m = preview?.metadata; if (!m) return
    set({ ...(draft.title ? {} : { title: m.title ?? '' }), ...(draft.short_description ? {} : { short_description: (m.description ?? '').slice(0, 600) }) })
    toast('info', 'Empty fields were filled with text taken directly from the website.')
  }
  const wp = draft.website_preview

  return <div className="space-y-6">
    <Card className="p-5">
      <Field label="Website URL" optional error={urlErr} hint="Paste the live site. TEKMEN's server reads its public title, description and preview image.">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1"><Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={draft.website_url} onChange={e => set({ website_url: e.target.value })} placeholder="https://example.com" className="pl-10" inputMode="url" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), fetchIt())} /></div>
          <Button variant="primary" onClick={fetchIt} loading={busy === 'fetch'} icon={<Wand2 size={16} />} disabled={!draft.website_url.trim()}>Generate preview</Button>
        </div>
      </Field>
      {err && <Alert tone="error" className="mt-4">{err}</Alert>}
      {preview?.warnings.map(w => <Alert key={w} tone="warn" className="mt-3">{w}</Alert>)}

      {preview && <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-700">Extracted from the website</p>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            {preview.metadata.image ? <img src={preview.metadata.image} alt="" className="aspect-[1.91/1] w-full bg-slate-100 object-cover" referrerPolicy="no-referrer" /> : <div className="grid aspect-[1.91/1] place-items-center bg-slate-100 text-sm text-slate-400">No Open Graph image</div>}
            <div className="space-y-1 p-3 text-sm">
              <p className="flex items-center gap-2 text-xs text-slate-500">{preview.metadata.favicon && <img src={preview.metadata.favicon} alt="" className="h-4 w-4" referrerPolicy="no-referrer" />}{preview.metadata.siteName ?? new URL(preview.finalUrl).hostname}</p>
              <p className="font-semibold text-navy">{preview.metadata.title ?? <span className="text-slate-400">No title found</span>}</p>
              <p className="text-slate-600">{preview.metadata.description ?? <span className="text-slate-400">No description found</span>}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => importImg('image')} loading={busy === 'image'} disabled={!preview.metadata.image} icon={<Download size={14} />}>Use preview image as cover</Button>
            <Button size="sm" onClick={() => importImg('shot')} loading={busy === 'shot'} disabled={!preview.screenshotAvailable} icon={<Camera size={14} />} title={preview.screenshotAvailable ? '' : 'No screenshot service configured'}>Capture screenshot</Button>
            <Button size="sm" onClick={fillFromSite} disabled={!!draft.title && !!draft.short_description}>Fill empty fields from site</Button>
          </div>
          {!preview.screenshotAvailable && <p className="mt-2 text-xs text-slate-500">Screenshots need a screenshot service (SCREENSHOT_URL_TEMPLATE). Without it, the Open Graph image or a manual upload is used. No screenshot is faked.</p>}
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Preview card text (editable)</p>
          <div className="space-y-3">
            <Field label="Preview title"><Input value={wp?.title ?? ''} onChange={e => set({ website_preview: { ...wp, title: e.target.value } })} /></Field>
            <Field label="Preview description"><Textarea rows={3} value={wp?.description ?? ''} onChange={e => set({ website_preview: { ...wp, description: e.target.value } })} /></Field>
          </div>
          <div className="mt-4 rounded-xl bg-violet/5 p-4">
            <p className="text-sm font-semibold text-navy">Let AI propose content from this website</p>
            <p className="mt-1 text-xs text-slate-500">Every factual claim comes with the quote it was taken from. Technologies are never guessed.</p>
            <Button className="mt-3" size="sm" variant="primary" onClick={analyze} loading={busy === 'ai'} disabled={!server?.ai.configured} icon={<Sparkles size={14} />}>Analyze website with AI</Button>
            {!server?.ai.configured && <p className="mt-2 text-xs text-slate-500">AI is not configured on the server.</p>}
          </div>
        </div>
      </div>}
      {!preview && wp && (wp.title || wp.image) && <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
        {wp.image ? <img src={wp.image} alt="" className="h-12 w-20 rounded-md object-cover" referrerPolicy="no-referrer" /> : <MonitorPlay className="text-slate-400" />}
        <div className="min-w-0"><p className="truncate font-semibold text-navy">{wp.title}</p><p className="text-xs text-slate-500">Saved preview{wp.fetchedAt ? ` · fetched ${new Date(wp.fetchedAt).toLocaleDateString()}` : ''}. Press "Generate preview" to refresh it.</p></div>
      </div>}
    </Card>

    {busy === 'ai' && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Reading the website and drafting suggestions…</div>}
    {ai && <AiDraftReview key={ai.at} origin="website" draft={ai.draft} current={draft} divisions={divisions} categories={categories} onApply={p => { set(p); setAi(null); toast('success', 'Applied. Review the result in "Project information".') }} />}

    <Card className="grid gap-4 p-5 sm:grid-cols-2">
      <Field label="Demo URL" optional error={draft.demo_url && !isValidHttpUrl(normalizeUrlInput(draft.demo_url)) ? 'Enter a valid web address.' : undefined}>
        <div className="relative"><ExternalLink size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input value={draft.demo_url} onChange={e => set({ demo_url: e.target.value })} placeholder="https://demo.example.com" className="pl-10" inputMode="url" /></div>
      </Field>
      <Field label="GitHub URL" optional error={draft.github_url && !isValidHttpUrl(normalizeUrlInput(draft.github_url)) ? 'Enter a valid web address.' : undefined}>
        <div className="relative"><Github size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input value={draft.github_url} onChange={e => set({ github_url: e.target.value })} placeholder="https://github.com/…" className="pl-10" inputMode="url" /></div>
      </Field>
    </Card>
  </div>
}
