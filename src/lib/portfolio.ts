// Public, read-only portfolio access. Uses Supabase's REST API with the public anon key, so it
// works in the hub AND inside the overlay injected into the Agency/Innovation sites (no SDK needed).
// Row Level Security guarantees only PUBLISHED projects (and their media) are ever returned.
import { projects as staticProjects } from '../data/projects'

// The project's PUBLIC values (they are in every browser anyway; Row Level Security protects the data).
// VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY override them, e.g. to point a build at another project.
const PUBLIC_SUPABASE_URL = 'https://uslkiykpwntquqvvbnid.supabase.co'
const PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzbGtpeWtwd250cXVxdnZibmlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MjY0MDcsImV4cCI6MjExMjUwMjQwN30.h7tHBEsvnZT8IEfu03ZghfBsEWptm1uD7iCzHHVcYbY'
export const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || PUBLIC_SUPABASE_URL).replace(/\/+$/, '')
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || PUBLIC_SUPABASE_ANON_KEY
export const backendConfigured = !!(SUPABASE_URL && SUPABASE_ANON_KEY) && import.meta.env.MODE !== 'test'

export type DivisionSlug = 'agency' | 'innovation' | 'team' | 'community'
export type MediaLite = { url: string; kind: 'image' | 'video'; alt_text: string | null; width: number | null; height: number | null; mime_type?: string | null; source?: string | null }
export type WebsitePreview = { title?: string | null; description?: string | null; siteName?: string | null; image?: string | null; favicon?: string | null; fetchedAt?: string; finalUrl?: string }

/** What a portfolio entry is. Each branch publishes its own kinds (enforced by the database). */
export type EntryType = 'visual' | 'video' | 'website' | 'product' | 'competition' | 'activity'
/** Team results are kept distinct on purpose: participation ≠ selection ≠ finalist ≠ prize ≠ victory. */
export type CompetitionResult = 'submitted' | 'participation' | 'selected' | 'finalist' | 'award' | 'winner'
export const RESULT_LABEL: Record<CompetitionResult, string> = {
  submitted: 'Application submitted', participation: 'Participated', selected: 'Selected',
  finalist: 'Finalist', award: 'Prize / award', winner: 'Winner',
}

export type PublicProject = {
  id: string; slug: string; title: string; entry_type: EntryType
  short_description: string | null; full_description: string | null
  problem_statement: string | null; solution_overview: string | null; key_features: string[]
  project_type: string | null; client_name: string | null; project_date: string | null
  website_url: string | null; demo_url: string | null; github_url: string | null; video_url: string | null
  result: CompetitionResult | null; location: string | null
  is_featured: boolean; display_order: number; published_at: string | null
  seo_title: string | null; seo_description: string | null
  cover_image_url: string | null; website_preview: WebsitePreview | null; is_legacy_static: boolean
  division: { slug: DivisionSlug; name: string }
  category: { slug: string; name: string } | null
  cover: MediaLite | null
  gallery: { position: number; media: MediaLite | null }[]
  technologies: { name: string; position: number }[]
}
export type PublicCategory = { id: string; slug: string; name: string; position: number; division: { slug: DivisionSlug } }

// Official branch names (founder's decision, December 2026).
export const DIVISIONS: { slug: DivisionSlug; name: string; short: string; tagline: string }[] = [
  { slug: 'agency', name: 'TEKMEN Revolution Agency', short: 'Agency', tagline: 'Digital presence & creative services' },
  { slug: 'innovation', name: 'TEKMEN Innovation Solutions', short: 'Innovation', tagline: 'Technology solutions' },
  { slug: 'team', name: 'TEKMEN Revolution Team', short: 'Team', tagline: 'Competitive innovation' },
  { slug: 'community', name: 'TEKMEN Revolution Community', short: 'Community', tagline: 'People & collaboration' },
]
export const isDivision = (s: string | undefined): s is DivisionSlug => !!s && DIVISIONS.some(d => d.slug === s)
export const divisionShort = (slug: DivisionSlug) => DIVISIONS.find(d => d.slug === slug)?.short ?? slug
/** Kinds shown as project cards. Visuals and videos have their own gallery layouts. */
export const CARD_TYPES: EntryType[] = ['product', 'website', 'competition', 'activity']

const SELECT = [
  'id,slug,title,entry_type,short_description,full_description,problem_statement,solution_overview,key_features',
  'project_type,client_name,project_date,website_url,demo_url,github_url,video_url,result,location,is_featured,display_order,published_at',
  'seo_title,seo_description,cover_image_url,website_preview,is_legacy_static',
  'division:ecosystem_divisions!inner(slug,name)',
  'cover:portfolio_media!portfolio_projects_cover_media_fk(url,kind,alt_text,width,height)',
  'gallery:portfolio_project_media(position,media:portfolio_media(url,kind,alt_text,width,height,mime_type,source))',
  'technologies:portfolio_project_technologies(name,position)',
].join(',')

async function rest<T>(path: string, init?: { count?: boolean; signal?: AbortSignal }): Promise<{ data: T; total: number | null }> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, ...(init?.count ? { Prefer: 'count=exact' } : {}) },
    signal: init?.signal,
  })
  if (!r.ok) throw new Error(`Portfolio request failed (${r.status})`)
  const total = Number(r.headers.get('content-range')?.split('/')[1])
  return { data: (await r.json()) as T, total: Number.isFinite(total) ? total : null }
}

export type ProjectQuery = { division?: DivisionSlug; category?: string; types?: EntryType[]; featured?: boolean; excludeLegacy?: boolean; limit?: number; offset?: number; signal?: AbortSignal }

export async function fetchPublishedProjects(q: ProjectQuery = {}): Promise<{ items: PublicProject[]; total: number }> {
  const limit = Math.min(q.limit ?? 12, 120), offset = q.offset ?? 0
  const select = q.category ? SELECT + ',category:portfolio_categories!inner(slug,name)' : SELECT + ',category:portfolio_categories(slug,name)'
  const p = new URLSearchParams({ select, status: 'eq.published', order: 'is_featured.desc,display_order.asc,published_at.desc.nullslast', limit: String(limit), offset: String(offset) })
  if (q.division) p.set('division.slug', `eq.${q.division}`)
  if (q.category) p.set('category.slug', `eq.${q.category}`)
  if (q.types?.length) p.set('entry_type', `in.(${q.types.join(',')})`)
  if (q.featured) p.set('is_featured', 'eq.true')
  if (q.excludeLegacy) p.set('is_legacy_static', 'eq.false')
  const { data, total } = await rest<PublicProject[]>(`portfolio_projects?${p}`, { count: true, signal: q.signal })
  return { items: data.map(normalize), total: total ?? data.length }
}

export async function fetchProjectBySlug(slug: string, signal?: AbortSignal): Promise<PublicProject | null> {
  const p = new URLSearchParams({ select: SELECT + ',category:portfolio_categories(slug,name)', status: 'eq.published', slug: `eq.${slug}`, limit: '1' })
  const { data } = await rest<PublicProject[]>(`portfolio_projects?${p}`, { signal })
  return data[0] ? normalize(data[0]) : null
}

export async function fetchCategories(division?: DivisionSlug, signal?: AbortSignal): Promise<PublicCategory[]> {
  const p = new URLSearchParams({ select: 'id,slug,name,position,division:ecosystem_divisions!inner(slug)', is_active: 'eq.true', order: 'position.asc' })
  if (division) p.set('division.slug', `eq.${division}`)
  return (await rest<PublicCategory[]>(`portfolio_categories?${p}`, { signal })).data
}

function normalize(p: PublicProject): PublicProject {
  return {
    ...p,
    key_features: p.key_features ?? [],
    gallery: [...(p.gallery ?? [])].filter(g => g.media).sort((a, b) => a.position - b.position),
    technologies: [...(p.technologies ?? [])].sort((a, b) => a.position - b.position),
  }
}

/** Best available card image: uploaded cover → legacy/static cover → first gallery image → website preview image → video thumbnail. */
export function coverOf(p: PublicProject): string | null {
  const cover = p.cover?.kind === 'video' ? null : p.cover?.url
  return cover ?? p.cover_image_url ?? p.gallery.find(g => g.media?.kind === 'image')?.media?.url ?? p.website_preview?.image ?? (p.video_url ? videoInfo(p.video_url)?.thumb ?? null : null)
}

/** YouTube / Vimeo link → id, format (Short or standard), player URL and thumbnail. */
export function videoInfo(u: string): { provider: 'youtube' | 'vimeo'; id: string; short: boolean; embed: string; thumb: string | null } | null {
  try {
    const x = new URL(u)
    const host = x.hostname.replace(/^www\.|^m\./, '')
    let id: string | null = null, short = false
    if (host === 'youtube.com' && x.searchParams.get('v')) id = x.searchParams.get('v')
    else if (host === 'youtube.com' && /^\/(shorts|embed|live)\//.test(x.pathname)) { id = x.pathname.split('/')[2]; short = x.pathname.startsWith('/shorts/') }
    else if (host === 'youtu.be') id = x.pathname.slice(1).split('/')[0]
    if (id && /^[\w-]{6,20}$/.test(id)) return { provider: 'youtube', id, short, embed: `https://www.youtube-nocookie.com/embed/${id}`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }
    if (host === 'vimeo.com' && /^\/\d+/.test(x.pathname)) { const v = x.pathname.split('/')[1]; return { provider: 'vimeo', id: v, short: false, embed: `https://player.vimeo.com/video/${v}`, thumb: null } }
  } catch { /* not a URL */ }
  return null
}
export const projectHref = (p: Pick<PublicProject, 'slug'>) => `/portfolio/project/${encodeURIComponent(p.slug)}`

/** Safe external link: only http(s). Anything else is dropped rather than rendered. */
export function safeHref(u: string | null | undefined): string | null {
  if (!u) return null
  try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:' ? x.toString() : null } catch { return null }
}

/** YouTube / Vimeo URL → embeddable player URL (other URLs are linked, not embedded). */
export function embedUrl(u: string): string | null {
  try {
    const x = new URL(u)
    const yt = x.hostname.replace(/^www\.|^m\./, '')
    if (yt === 'youtube.com' && x.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.searchParams.get('v')!)}`
    if (yt === 'youtube.com' && x.pathname.startsWith('/shorts/')) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.pathname.split('/')[2])}`
    if (yt === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.pathname.slice(1))}`
    if (yt === 'vimeo.com' && /^\/\d+/.test(x.pathname)) return `https://player.vimeo.com/video/${x.pathname.split('/')[1]}`
  } catch { /* not a URL */ }
  return null
}

/** Static fallback (src/data/projects.ts) when no backend is configured or it is unreachable. */
const catMap: Record<string, { slug: string; name: string }> = {
  'IoT': { slug: 'iot', name: 'IoT' }, 'Mobile App': { slug: 'mobile-apps', name: 'Mobile Apps' },
  'AI Solution': { slug: 'ai', name: 'AI' }, 'Digital Platform': { slug: 'digital-platforms', name: 'Digital Platforms' },
  'Web App': { slug: 'web-apps', name: 'Web Apps' }, 'Web Development': { slug: 'web-development', name: 'Web Development' },
}
const img = (url: string, alt: string): MediaLite => ({ url, kind: 'image', alt_text: alt, width: null, height: null, source: 'external' })
export const fallbackProjects: PublicProject[] = staticProjects.map((p, i) => ({
  id: p.id, slug: p.id, title: p.name, entry_type: p.division === 'agency' ? 'website' : 'product', short_description: p.text, full_description: p.full ?? null, problem_statement: p.problem ?? null,
  solution_overview: p.solution ?? null, key_features: p.features ?? [], project_type: p.status, client_name: null, project_date: null,
  website_url: p.website ?? null, demo_url: p.demo ?? null, github_url: p.repo ?? null, video_url: null, result: null, location: null,
  is_featured: i < 2, display_order: i, published_at: null,
  seo_title: null, seo_description: null, cover_image_url: p.image ?? null, website_preview: p.logo ? { favicon: p.logo } : null, is_legacy_static: true,
  division: DIVISIONS.find(d => d.slug === (p.division ?? 'innovation'))!, category: catMap[p.category] ?? null,
  cover: p.image ? img(p.image, `${p.name}: screenshot of the live project`) : null,
  gallery: [
    ...(p.video ? [{ position: 0, media: { url: p.video, kind: 'video' as const, alt_text: `${p.name} video`, width: null, height: null, source: 'external' } }] : []),
    ...(p.gallery ?? []).map((g, k) => ({ position: k + 1, media: img(g.url, g.alt) })),
  ],
  technologies: p.tech.map((name, position) => ({ name, position })),
}))
export const fallbackBySlug = (slug: string) => fallbackProjects.find(p => p.slug === slug) ?? null
