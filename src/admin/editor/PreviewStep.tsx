import { CheckCircle2, Circle, AlertTriangle } from 'lucide-react'
import { useAdmin } from '../context'
import { normalizeUrlInput, type ProjectDraft } from '../api'
import { ProjectCover } from '../../components/PortfolioParts'
import type { DivisionSlug, PublicProject } from '../../lib/portfolio'
import { Card } from '../ui'

export function toPublic(d: ProjectDraft, divisions: { id: string; slug: string; name: string }[], categories: { id: string; slug: string; name: string }[]): PublicProject {
  const div = divisions.find(x => x.id === d.division_id), cat = categories.find(c => c.id === d.category_id)
  const cover = d.gallery.find(m => m.id === d.cover_media_id)
  return {
    id: d.id ?? 'preview', slug: d.slug || 'preview', title: d.title || 'Untitled', entry_type: d.entry_type, short_description: d.short_description || null,
    full_description: d.full_description || null, problem_statement: d.problem_statement || null, solution_overview: d.solution_overview || null,
    key_features: d.key_features, project_type: d.project_type || null, client_name: d.client_name || null, project_date: d.project_date || null,
    website_url: d.website_url || null, demo_url: d.demo_url || null, github_url: d.github_url || null, is_featured: d.is_featured,
    video_url: d.video_url ? normalizeUrlInput(d.video_url) : null, result: d.result, location: d.location || null,
    display_order: d.display_order, published_at: null, seo_title: d.seo_title || null, seo_description: d.seo_description || null,
    cover_image_url: d.cover_image_url, website_preview: d.website_preview, is_legacy_static: !!d.is_legacy_static,
    division: { slug: (div?.slug ?? 'agency') as DivisionSlug, name: div?.name ?? '—' }, category: cat ? { slug: cat.slug, name: cat.name } : null,
    cover: cover ? { url: cover.url, kind: cover.kind, alt_text: cover.alt_text, width: cover.width, height: cover.height } : null,
    gallery: d.gallery.map((m, position) => ({ position, media: { url: m.url, kind: m.kind, alt_text: m.alt_text, width: m.width, height: m.height, source: m.source } })),
    technologies: d.technologies.map((name, position) => ({ name, position })),
  }
}

export function PreviewStep({ draft }: { draft: ProjectDraft }) {
  const { divisions, categories } = useAdmin()
  const p = toPublic(draft, divisions, categories)
  const hasCover = !!(draft.cover_media_id || draft.cover_image_url || draft.website_preview?.image || draft.gallery.some(m => m.kind === 'image'))
  const checks: [boolean, string, boolean][] = [
    [!!draft.title.trim(), 'Title', true], [!!draft.division_id, 'Business division', true], [!!draft.short_description.trim(), 'Short description (shown on the card)', true],
    [hasCover, 'Cover image', false], [!!draft.category_id, 'Category (needed for portfolio filters)', false], [!!draft.full_description.trim(), 'Full description', false],
    [!!(draft.seo_title && draft.seo_description), 'SEO title & description', false],
  ]
  return <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">Project page preview</div>
        <div className="bg-[#0c1124] px-6 py-8 text-white">
          <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-white/10 px-3 py-1 font-semibold">{p.division.name}</span>{p.category && <span className="rounded-full bg-royal/30 px-3 py-1 font-semibold">{p.category.name}</span>}</div>
          <h2 className="mt-3 text-3xl font-extrabold">{p.title}</h2>{p.short_description && <p className="mt-2 text-white/75">{p.short_description}</p>}
        </div>
        <div className="space-y-5 p-6">
          <ProjectCover p={p} className="aspect-video w-full rounded-xl" />
          {p.full_description && <div><h3 className="font-extrabold text-navy">About the project</h3>{p.full_description.split(/\n{2,}/).map((t, i) => <p key={i} className="mt-2 text-sm leading-relaxed text-slate-600">{t}</p>)}</div>}
          {p.problem_statement && <div><h3 className="font-extrabold text-navy">The problem</h3><p className="mt-2 text-sm text-slate-600">{p.problem_statement}</p></div>}
          {p.solution_overview && <div><h3 className="font-extrabold text-navy">The solution</h3><p className="mt-2 text-sm text-slate-600">{p.solution_overview}</p></div>}
          {p.key_features.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">{p.key_features.map(f => <li key={f}>{f}</li>)}</ul>}
          {p.gallery.length > 1 && <div className="grid grid-cols-3 gap-2">{p.gallery.slice(0, 6).map(g => g.media!.kind === 'image' ? <img key={g.media!.url} src={g.media!.url} alt="" className="aspect-square rounded-lg object-cover" /> : <div key={g.media!.url} className="grid aspect-square place-items-center rounded-lg bg-navy text-xs text-white">Video</div>)}</div>}
        </div>
      </Card>
    </div>
    <div className="space-y-6">
      <Card className="p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Portfolio card</p>
        <div className="pointer-events-none overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-hidden>
          <ProjectCover p={p} className="aspect-video w-full" />
          <div className="p-4"><div className="flex gap-1.5">{p.category && <span className="rounded-full bg-royal/10 px-2.5 py-0.5 text-[11px] font-semibold text-royal">{p.category.name}</span>}</div>
            <p className="mt-2 font-bold text-navy">{p.title}</p>{p.short_description && <p className="mt-1 line-clamp-3 text-sm text-slate-600">{p.short_description}</p>}
            {p.technologies.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{p.technologies.slice(0, 6).map(t => <span key={t.name} className="rounded bg-mist px-1.5 py-0.5 text-[10px] text-slate-600">{t.name}</span>)}</div>}</div>
        </div>
      </Card>
      <Card className="p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Publication checklist</p>
        <ul className="space-y-2 text-sm">{checks.map(([ok, label, req]) => <li key={label} className="flex items-center gap-2">
          {ok ? <CheckCircle2 size={16} className="text-royal" /> : req ? <AlertTriangle size={16} className="text-amber-500" /> : <Circle size={16} className="text-slate-300" />}
          <span className={ok ? 'text-navy' : 'text-slate-500'}>{label}{req && !ok && <span className="ml-1 text-xs font-semibold text-amber-600">required</span>}</span>
        </li>)}</ul>
        <p className="mt-3 text-xs text-slate-500">Publishing puts it on <strong>/portfolio/{p.division.slug}</strong> and the project page <strong>/portfolio/project/{draft.slug || '…'}</strong>.</p>
      </Card>
    </div>
  </div>
}
