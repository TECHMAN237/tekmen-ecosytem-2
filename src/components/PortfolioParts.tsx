import { Link } from 'react-router-dom'
import { ImageOff, Play, ArrowUpRight, Star } from 'lucide-react'
import { coverOf, projectHref, type PublicProject } from '../lib/portfolio'
import { useSpotlight } from './ui'
import type { Source } from '../lib/usePortfolio'

/** Card cover. Uses the uploaded cover, then fallbacks; never a fake screenshot. */
export function ProjectCover({ p, className = '' }: { p: PublicProject; className?: string }) {
  const src = coverOf(p)
  if (p.cover?.kind === 'video') {
    return <div className={`relative bg-ink ${className}`}>
      <video src={p.cover.url} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-label={`${p.title} video preview`} />
      <span className="absolute inset-0 grid place-items-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-navy shadow-lg"><Play size={20} /></span></span>
    </div>
  }
  if (!src) {
    // No real visual yet: an honest, on-brand placeholder (never a fake screenshot).
    return <div role="img" aria-label={`${p.title}: visual coming soon`} className={`relative grid place-items-center overflow-hidden bg-[radial-gradient(120%_90%_at_70%_20%,#1d2a6b_0%,#101a39_55%,#0c1124_100%)] text-white ${className}`}>
      <div className="dotgrid absolute inset-0 opacity-70" aria-hidden />
      <span className="xs-node xs-node-sm left-[18%] top-[30%]" aria-hidden /><span className="xs-node right-[22%] top-[58%]" aria-hidden style={{ animationDelay: '-1.2s' }} />
      <div className="relative px-6 text-center">
        {p.website_preview?.favicon ? <img src={p.website_preview.favicon} alt="" className="mx-auto mb-3 h-10 w-10 rounded-lg" loading="lazy" /> : <ImageOff size={22} className="mx-auto mb-3 text-white/40" aria-hidden />}
        <p className="text-xl font-extrabold tracking-[-0.02em]">{p.title}</p>
        <p className="mt-1 text-xs font-medium text-white/55">Visual coming soon</p>
      </div>
    </div>
  }
  return <img src={src} alt={p.cover?.alt_text || `${p.title} preview`} loading="lazy" decoding="async"
    width={p.cover?.width ?? undefined} height={p.cover?.height ?? undefined} className={`object-cover ${className}`} />
}

const tagCls = 'rounded-full border border-white/20 bg-night/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md'

/** Status line (e.g. "V1 platform · V2 wearable in development") with a live dot. Never invents a status. */
function Status({ text, light = false }: { text: string | null; light?: boolean }) {
  if (!text) return null
  return <span className={`inline-flex items-center gap-2 text-xs font-semibold ${light ? 'text-white/80' : 'text-slate-500'}`}>
    <span className="relative grid h-2 w-2 place-items-center"><span className="absolute h-2 w-2 animate-ping rounded-full bg-cyan-hi/60" /><span className="h-1.5 w-1.5 rounded-full bg-cyan-hi" /></span>{text}
  </span>
}

/** Project card: full-bleed cover, glass tags on the image, status, tech pills, hover ring + spotlight.
 *  Every card opens the project page (live projects from Supabase, static ones from src/data/projects.ts). */
export function ProjectCard({ p, source, showDivision = false, compact = false }: { p: PublicProject; source: Source; showDivision?: boolean; compact?: boolean }) {
  const spot = useSpotlight<HTMLAnchorElement>()
  return (
    <Link ref={spot} to={projectHref(p)} data-source={source} className="spot spot-light ring-hover card card-lift group relative flex h-full flex-col overflow-hidden rounded-3xl">
      <div className="relative overflow-hidden">
        <ProjectCover p={p} className={`card-media w-full ${compact ? 'aspect-[16/9]' : 'aspect-[16/10]'}`} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-night/20" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          {showDivision && <span className={tagCls}>{p.division.name.replace('TEKMEN ', '')}</span>}
          {p.category && <span className={tagCls}>{p.category.name}</span>}
        </div>
        {p.website_preview?.favicon && <img src={p.website_preview.favicon} alt="" className="absolute right-4 top-4 h-10 w-10 rounded-xl bg-night/60 p-1 ring-1 ring-white/20 backdrop-blur" loading="lazy" />}
        <span className="absolute bottom-4 right-4 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-white text-navy opacity-0 shadow-xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100" aria-hidden><ArrowUpRight size={18} /></span>
      </div>
      <div className="relative flex flex-1 flex-col p-6">
        <Status text={p.project_type} />
        <h3 className="mt-2 text-xl font-extrabold tracking-[-0.02em] text-navy transition-colors group-hover:text-royal">{p.title}</h3>
        {p.short_description && <p className={`mt-2 flex-1 text-sm leading-relaxed text-slate-600 ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>{p.short_description}</p>}
        {p.technologies.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{p.technologies.slice(0, compact ? 3 : 5).map(t => <span key={t.name} className="rounded-md border border-slate-200 bg-mist px-2 py-1 font-mono text-[10.5px] font-medium text-slate-600">{t.name}</span>)}</div>}
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-royal">View project<ArrowUpRight size={15} className="card-arrow" /></span>
      </div>
    </Link>
  )
}

/** Large featured card: the cover fills the card, text sits on a dark gradient at the bottom. */
export function FeaturedProjectCard({ p, source }: { p: PublicProject; source: Source }) {
  const spot = useSpotlight<HTMLAnchorElement>()
  return (
    <Link ref={spot} to={projectHref(p)} data-source={source} className="spot ring-hover card-lift group relative flex h-full min-h-[30rem] flex-col justify-end overflow-hidden rounded-3xl bg-night text-white shadow-2xl shadow-navy/30">
      <ProjectCover p={p} className="card-media absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night via-night/75 to-night/5" />
      <div className="absolute left-6 top-6 flex flex-wrap gap-1.5 sm:left-8 sm:top-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-hi px-3 py-1 text-[11px] font-bold text-night"><Star size={12} className="fill-night" />Featured</span>
        {p.category && <span className={tagCls}>{p.category.name}</span>}
      </div>
      <div className="relative p-6 sm:p-9">
        {p.website_preview?.favicon && <img src={p.website_preview.favicon} alt="" className="mb-4 h-14 w-14 rounded-2xl bg-night/60 p-1.5 ring-1 ring-white/20 backdrop-blur" loading="lazy" />}
        <Status text={p.project_type} light />
        <h3 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">{p.title}</h3>
        {p.short_description && <p className="mt-3 max-w-xl text-white/75 sm:text-[1.05rem]">{p.short_description}</p>}
        {p.technologies.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{p.technologies.slice(0, 6).map(t => <span key={t.name} className="rounded-md border border-white/15 bg-white/10 px-2 py-1 font-mono text-[10.5px] font-medium text-white/85 backdrop-blur">{t.name}</span>)}</div>}
        <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-navy transition group-hover:bg-cyan-hi">Discover {p.title}<ArrowUpRight size={16} className="card-arrow" /></span>
      </div>
    </Link>
  )
}

export function CardSkeleton() {
  return <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white" aria-hidden>
    <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
    <div className="space-y-3 p-5"><div className="h-4 w-24 animate-pulse rounded bg-slate-200" /><div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" /><div className="h-3 w-full animate-pulse rounded bg-slate-100" /><div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" /></div>
  </div>
}

export function FilterChips({ options, value, onChange, label }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; label: string }) {
  return <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
    {options.map(o => <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
      className={`press rounded-full px-4 py-2 text-sm font-semibold ${value === o.value ? 'grad-btn text-white shadow-md shadow-royal/20' : 'border border-slate-300 bg-white text-slate-600 hover:border-royal hover:text-royal'}`}>{o.label}</button>)}
  </div>
}
