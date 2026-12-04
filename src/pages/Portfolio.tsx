import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Github, Globe, PlayCircle, CalendarCheck } from 'lucide-react'
import { Container, Cta } from '../components/ui'
import { PageHero, PAGE_HERO_HEIGHT } from '../components/PageHero'
import { Depth, Tilt3D } from '../components/motion'
import { CONSULT, consultHref } from '../data/site'
import { coverOf } from '../lib/portfolio'
import { ProjectCard, CardSkeleton, FilterChips, ProjectCover } from '../components/PortfolioParts'
import { usePublishedProjects, useCategories } from '../lib/usePortfolio'
import { backendConfigured, DIVISIONS, embedUrl, fallbackBySlug, fetchProjectBySlug, isDivision, safeHref, type DivisionSlug, type PublicProject } from '../lib/portfolio'
import { NotFound } from './Simple'

// Photo behind the header of each portfolio page.
const heroImage: Record<DivisionSlug | 'all', string> = {
  all: '/img/site/hero-portfolio.webp', agency: '/img/site/hero-portfolio-agency.webp', innovation: '/img/site/hero-portfolio-innovation.webp',
  team: '/img/site/hero-portfolio-team.webp', community: '/img/site/hero-portfolio-community.webp',
}

function PortfolioGrid({ division }: { division?: DivisionSlug }) {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const cats = useCategories(division)
  const { items, status, source, hasMore, loadMore, loadingMore, total } = usePublishedProjects({ division, category: category || undefined })

  // Only show filters relevant to this division (from the database; static mode derives them from the items).
  const options = useMemo(() => {
    const list = cats.length ? cats.map(c => ({ value: c.slug, label: c.name }))
      : Array.from(new Map(items.filter(p => p.category).map(p => [p.category!.slug, p.category!.name])).entries()).map(([value, label]) => ({ value, label }))
    return [{ value: '', label: 'All' }, ...list]
  }, [cats, items])
  const setCategory = (v: string) => { const n = new URLSearchParams(params); if (v) n.set('category', v); else n.delete('category'); setParams(n, { replace: true }) }

  return (
    <section className="bg-mist py-14"><Container>
      {division && <div className="mb-8"><FilterChips label="Filter by category" options={options} value={category} onChange={setCategory} /></div>}
      {status === 'loading' ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}</div>
      ) : status === 'error' ? (
        <p role="alert" className="rounded-2xl bg-white p-10 text-center text-slate-600">The portfolio couldn't be loaded right now. Please refresh the page in a moment.</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center"><p className="font-semibold text-navy">No projects here yet.</p><p className="mt-1 text-sm text-slate-500">{category ? 'Try another category.' : 'New work will appear here as soon as it is published.'}</p></div>
      ) : (
        <>
          <p className="mb-5 text-sm text-slate-500" aria-live="polite">{total} project{total === 1 ? '' : 's'}</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((p, i) => <Depth key={p.id} delay={(i % 3) * 110} className="h-full"><Tilt3D max={6} className="h-full rounded-2xl"><ProjectCard p={p} source={source} showDivision={!division} /></Tilt3D></Depth>)}</div>
          {hasMore && <div className="mt-10 text-center"><button onClick={loadMore} disabled={loadingMore} className="press rounded-full border border-navy/15 bg-white px-7 py-3 text-sm font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-60">{loadingMore ? 'Loading…' : 'Load more projects'}</button></div>}
        </>
      )}
    </Container></section>
  )
}

export function PortfolioPage() {
  const { division } = useParams()
  const d = DIVISIONS.find(x => x.slug === division)
  useEffect(() => { document.title = d ? `${d.name} Portfolio — TEKMEN Revolution` : 'Portfolio — TEKMEN Revolution' }, [d])
  if (division !== undefined && !isDivision(division)) return <NotFound />
  return <>
    <PageHero eyebrow={d ? `${d.name} · Portfolio` : 'Portfolio'} title={d ? d.tagline.charAt(0).toUpperCase() + d.tagline.slice(1) + '.' : 'Work across the whole ecosystem.'}
      text={d ? `Published work from ${d.name}.` : 'Technology products first, plus creative work, competitions and community projects.'} image={heroImage[d?.slug ?? 'all']}>
      <Cta to={CONSULT}>Start your project</Cta>
    </PageHero>
    <nav aria-label="Divisions" className="border-b border-slate-200 bg-white"><Container className="flex gap-1 overflow-x-auto py-3">
      {[{ slug: '', short: 'All' }, ...DIVISIONS].map(x => (
        <Link key={x.slug} to={x.slug ? `/portfolio/${x.slug}` : '/portfolio'} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${(division ?? '') === x.slug ? 'bg-navy text-white' : 'text-slate-600 hover:bg-mist'}`}>{x.short}</Link>
      ))}
    </Container></nav>
    <PortfolioGrid key={division ?? 'all'} division={d?.slug} />
    <section className="bg-mist pb-20"><Container><Depth><div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-br from-royal to-violet p-8 text-white shadow-2xl shadow-royal/30 sm:flex-row sm:items-center sm:p-10">
      <div><h2 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Want a project like these?</h2><p className="mt-2 text-white/85">Tell us about it in a free consultation with TEKMEN Innovation Solutions.</p></div>
      <Cta to={CONSULT} variant="light">Schedule a free consultation</Cta>
    </div></Depth></Container></section>
  </>
}

function Paragraphs({ text }: { text: string }) {
  return <>{text.split(/\n{2,}/).map((para, i) => <p key={i} className="mt-4 leading-relaxed text-slate-600 first:mt-0">{para}</p>)}</>
}

export function ProjectDetailPage() {
  const { slug = '' } = useParams()
  const [p, setP] = useState<PublicProject | null | undefined>(undefined)
  const [err, setErr] = useState(false)
  useEffect(() => {
    // Without a backend (or if it fails / doesn't know the slug) the static projects still have a detail page.
    if (!backendConfigured) { setP(fallbackBySlug(slug)); return }
    const ac = new AbortController(); setP(undefined); setErr(false)
    fetchProjectBySlug(slug, ac.signal).then(r => setP(r ?? fallbackBySlug(slug)))
      .catch(() => { if (ac.signal.aborted) return; const f = fallbackBySlug(slug); if (f) setP(f); else setErr(true) })
    return () => ac.abort()
  }, [slug])
  useEffect(() => {
    if (!p) return
    document.title = p.seo_title || `${p.title} — TEKMEN Revolution`
    const m = document.querySelector('meta[name="description"]') ?? Object.assign(document.head.appendChild(document.createElement('meta')), { name: 'description' })
    m.setAttribute('content', p.seo_description || p.short_description || '')
  }, [p])

  if (err) return <PageHero eyebrow="Portfolio" title="Couldn't load this project" text="Please check your connection and try again." image={heroImage.all}><Cta to="/portfolio">Back to portfolio</Cta></PageHero>
  if (p === undefined) return <section className={`flex items-end bg-night pb-16 ${PAGE_HERO_HEIGHT}`}><Container><div className="h-12 w-2/3 animate-pulse rounded bg-white/10" /><div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-white/10" /></Container></section>
  if (p === null) return <PageHero eyebrow="Portfolio" title="Project not found" text="This project doesn't exist or isn't published." image={heroImage.all}><Cta to="/portfolio">Back to portfolio</Cta></PageHero>

  const links = [
    { href: safeHref(p.website_url), label: 'Visit website', icon: Globe },
    { href: safeHref(p.demo_url), label: 'Live demo', icon: ExternalLink },
    { href: safeHref(p.github_url), label: 'Source code', icon: Github },
  ].filter(l => l.href)
  const gallery = p.gallery.map(g => g.media!).filter(m => m.url !== p.cover?.url)
  const backTo = `/portfolio/${p.division.slug}`
  return <>
    <PageHero eyebrow={[p.division.name, p.category?.name, p.project_type].filter(Boolean).join(' · ')} title={p.title} text={p.short_description ?? undefined} image={coverOf(p) ?? heroImage[p.division.slug] ?? heroImage.all} imagePosition="center top">
      {links.map(l => <a key={l.label} href={l.href!} target="_blank" rel="noopener noreferrer" className="press inline-flex items-center gap-2 rounded-full grad-btn px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-royal/25 hover:brightness-110"><l.icon size={16} />{l.label}</a>)}
      <Link to={backTo} className="press inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"><ArrowLeft size={16} />{p.division.name} portfolio</Link>
    </PageHero>
    {(p.client_name || p.project_date) && <div className="border-b border-slate-200 bg-white"><Container className="flex flex-wrap gap-x-8 gap-y-1 py-4 text-sm text-slate-500">
      {p.client_name && <span>Client: <span className="font-semibold text-navy">{p.client_name}</span></span>}
      {p.project_date && <span>{new Date(p.project_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}</span>}
    </Container></div>}
    <section className="bg-white py-16"><Container className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
      <div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
          {p.cover?.kind === 'video' ? <video src={p.cover.url} controls playsInline preload="metadata" className="aspect-video w-full bg-black" /> : <ProjectCover p={p} className="aspect-video w-full" />}
        </div>
        {p.full_description && <div className="mt-10"><h2 className="text-xl font-extrabold text-navy">About the project</h2><div className="mt-3"><Paragraphs text={p.full_description} /></div></div>}
        {p.problem_statement && <div className="mt-8"><h2 className="text-xl font-extrabold text-navy">The problem</h2><div className="mt-3"><Paragraphs text={p.problem_statement} /></div></div>}
        {p.solution_overview && <div className="mt-8"><h2 className="text-xl font-extrabold text-navy">The solution</h2><div className="mt-3"><Paragraphs text={p.solution_overview} /></div></div>}
        {gallery.length > 0 && <div className="mt-10"><h2 className="text-xl font-extrabold text-navy">Gallery</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{gallery.map(m => m.kind === 'video'
            ? (m.source === 'external' ? (embedUrl(m.url)
              ? <iframe key={m.url} src={embedUrl(m.url)!} title={m.alt_text || `${p.title} video`} className="aspect-video w-full rounded-xl" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" />
              : <a key={m.url} href={safeHref(m.url) ?? '#'} target="_blank" rel="noopener noreferrer" className="flex aspect-video items-center justify-center gap-2 rounded-xl bg-ink text-white"><PlayCircle />Watch video</a>)
              : <video key={m.url} src={m.url} controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />)
            : <img key={m.url} src={m.url} alt={m.alt_text || `${p.title} image`} loading="lazy" decoding="async" className="w-full rounded-xl border border-slate-200 object-cover" />)}</div></div>}
      </div>
      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        {p.key_features.length > 0 && <div className="rounded-2xl bg-mist p-6"><h2 className="font-extrabold text-navy">Key features</h2><ul className="mt-3 space-y-2 text-sm text-slate-600">{p.key_features.map(f => <li key={f} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-royal" />{f}</li>)}</ul></div>}
        {p.technologies.length > 0 && <div className="rounded-2xl bg-mist p-6"><h2 className="font-extrabold text-navy">Technologies</h2><div className="mt-3 flex flex-wrap gap-1.5">{p.technologies.map(t => <span key={t.name} className="rounded-md bg-white px-2 py-1 text-xs font-medium text-slate-600">{t.name}</span>)}</div></div>}
        <div className="rounded-2xl bg-night p-6 text-white"><p className="font-bold">Need something similar?</p><p className="mt-1 text-sm text-white/70">Get a free consultation and a clear plan.</p>
          <Link to={consultHref(p.title + ' (similar project)')} className="cta-ring press mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full grad-btn px-5 py-3 text-sm font-bold text-white"><CalendarCheck size={16} />Start a similar project</Link></div>
      </aside>
    </Container></section>
  </>
}
