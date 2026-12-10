import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ImageOff, Play, ArrowUpRight, Star, X, ChevronLeft, ChevronRight, Trophy, MapPin, ExternalLink } from 'lucide-react'
import { coverOf, divisionShort, projectHref, RESULT_LABEL, safeHref, videoInfo, type PublicProject } from '../lib/portfolio'
import { useSpotlight } from './ui'
import type { Source } from '../lib/usePortfolio'

/** Card cover. Uses the uploaded cover, then fallbacks; never a fake screenshot. */
export function ProjectCover({ p, className = '' }: { p: PublicProject; className?: string }) {
  const src = coverOf(p)
  if (p.cover?.kind === 'video' && !src) {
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
          {showDivision && <span className={tagCls}>{divisionShort(p.division.slug)}</span>}
          {p.category && <span className={tagCls}>{p.category.name}</span>}
          {p.result && <ResultBadge result={p.result} />}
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

/** Exact competition outcome. Never rounded up: "Participated" is never shown as a win. */
export function ResultBadge({ result, light = true }: { result: NonNullable<PublicProject['result']>; light?: boolean }) {
  const top = result === 'winner' || result === 'award'
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${top ? 'bg-cyan-hi text-night' : light ? 'border border-white/20 bg-night/55 text-white backdrop-blur-md' : 'bg-royal/10 text-royal'}`}>
    <Trophy size={11} />{RESULT_LABEL[result]}
  </span>
}

/** Agency graphic design: a masonry wall of visuals; a click opens them full screen. */
export function VisualGallery({ items }: { items: PublicProject[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const list = items.filter(p => coverOf(p))
  return <>
    <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
      {list.map((p, i) => <button key={p.id} type="button" onClick={() => setOpen(i)} className="group relative mb-3 block w-full overflow-hidden rounded-2xl bg-slate-200 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-xl sm:mb-4" aria-label={`Open ${p.title}`}>
        <img src={coverOf(p)!} alt={p.cover?.alt_text || p.title} loading="lazy" decoding="async" className="w-full transition duration-500 group-hover:scale-[1.03]" />
        {(p.project_type || p.client_name) && <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-night/85 to-transparent px-3 pb-3 pt-8 text-left text-xs font-semibold text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
          {[p.project_type, p.client_name].filter(Boolean).join(' · ')}</span>}
      </button>)}
    </div>
    {open !== null && list[open] && <Lightbox items={list} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
  </>
}

function Lightbox({ items, index, onIndex, onClose }: { items: PublicProject[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const go = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    document.addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [go, onClose])
  const p = items[index]
  return <div role="dialog" aria-modal="true" aria-label={p.title} className="fade-in fixed inset-0 z-[80] flex flex-col bg-night/95 backdrop-blur" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="flex items-center justify-between px-4 py-3 text-white sm:px-6">
      <p className="min-w-0 truncate text-sm font-semibold">{[p.project_type, p.client_name].filter(Boolean).join(' · ') || 'TEKMEN Revolution Agency'}<span className="ml-3 text-white/45">{index + 1} / {items.length}</span></p>
      <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button>
    </div>
    <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6 sm:px-16" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <img key={p.id} src={coverOf(p)!} alt={p.cover?.alt_text || p.title} className="pop max-h-full max-w-full rounded-xl object-contain shadow-2xl" />
      {items.length > 1 && <>
        <button onClick={() => go(-1)} aria-label="Previous" className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-4"><ChevronLeft /></button>
        <button onClick={() => go(1)} aria-label="Next" className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-4"><ChevronRight /></button>
      </>}
    </div>
  </div>
}

/** Agency video editing: thumbnails (YouTube's own) that open the player in a modal. */
export function VideoGrid({ items }: { items: PublicProject[] }) {
  const [open, setOpen] = useState<PublicProject | null>(null)
  return <>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(p => {
        const info = p.video_url ? videoInfo(p.video_url) : null
        const thumb = coverOf(p)
        return <button key={p.id} type="button" onClick={() => setOpen(p)} className="card card-lift group flex flex-col overflow-hidden rounded-3xl text-left">
          <div className="relative aspect-video overflow-hidden bg-ink">
            {thumb ? <img src={thumb} alt="" loading="lazy" className="card-media h-full w-full object-cover" />
              : p.cover?.kind === 'video' ? <video src={p.cover.url} muted playsInline preload="metadata" className="h-full w-full object-cover" /> : null}
            <span className="absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
            <span className="absolute inset-0 grid place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-white/95 text-navy shadow-xl transition group-hover:scale-110"><Play size={22} className="ml-0.5 fill-navy" /></span></span>
            {info?.short && <span className="absolute left-3 top-3 rounded-full bg-night/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">Short</span>}
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-extrabold tracking-[-0.01em] text-navy group-hover:text-royal">{p.title}</h3>
            {p.short_description && <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{p.short_description}</p>}
            {p.client_name && <p className="mt-2 text-xs font-semibold text-slate-500">Client: {p.client_name}</p>}
          </div>
        </button>
      })}
    </div>
    {open && <VideoModal p={open} onClose={() => setOpen(null)} />}
  </>
}

export function VideoPlayer({ url, title, className = '' }: { url: string; title: string; className?: string }) {
  const info = videoInfo(url)
  if (info) return <iframe src={`${info.embed}${info.provider === 'youtube' ? '?rel=0' : ''}`} title={title} className={`${info.short ? 'aspect-[9/16] max-h-[78vh]' : 'aspect-video'} w-full rounded-xl bg-black ${className}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
  if (/\.(mp4|webm)(\?|$)/i.test(url) || url.includes('/storage/v1/object/public/')) return <video src={url} controls playsInline preload="metadata" className={`aspect-video w-full rounded-xl bg-black ${className}`} />
  const href = safeHref(url)
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className={`flex aspect-video w-full items-center justify-center gap-2 rounded-xl bg-ink text-white ${className}`}><ExternalLink size={18} />Watch the video</a> : null
}

function VideoModal({ p, onClose }: { p: PublicProject; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  const url = p.video_url ?? (p.cover?.kind === 'video' ? p.cover.url : null)
  const short = p.video_url ? videoInfo(p.video_url)?.short : false
  return <div role="dialog" aria-modal="true" aria-label={p.title} className="fade-in fixed inset-0 z-[80] grid place-items-center bg-night/90 p-4 backdrop-blur" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className={`modal-in w-full ${short ? 'max-w-sm' : 'max-w-4xl'}`}>
      <div className="mb-3 flex items-center justify-between gap-3 text-white"><p className="truncate font-bold">{p.title}</p>
        <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button></div>
      {url ? <VideoPlayer url={url} title={p.title} /> : <p className="rounded-xl bg-white/10 p-8 text-center text-white/70">This video is not available.</p>}
    </div>
  </div>
}

/** Small facts line for competitions and events: result, place, date. */
export function EventFacts({ p, light = false }: { p: PublicProject; light?: boolean }) {
  if (!p.result && !p.location && !p.project_date) return null
  const c = light ? 'text-white/80' : 'text-slate-500'
  return <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm ${c}`}>
    {p.result && <ResultBadge result={p.result} light={light} />}
    {p.location && <span className="inline-flex items-center gap-1.5"><MapPin size={14} />{p.location}</span>}
    {p.project_date && <span>{new Date(p.project_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}</span>}
  </div>
}

export function FilterChips({ options, value, onChange, label }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; label: string }) {
  return <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
    {options.map(o => <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
      className={`press rounded-full px-4 py-2 text-sm font-semibold ${value === o.value ? 'grad-btn text-white shadow-md shadow-royal/20' : 'border border-slate-300 bg-white text-slate-600 hover:border-royal hover:text-royal'}`}>{o.label}</button>)}
  </div>
}
