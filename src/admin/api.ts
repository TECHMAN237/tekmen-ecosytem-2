// Admin data layer: Supabase queries, uploads with progress, and calls to the /api functions.
import { sb, SB_URL, SB_KEY } from './supabase'
import type { CompetitionResult, DivisionSlug, EntryType, WebsitePreview } from '../lib/portfolio'
export type { CompetitionResult, EntryType }

export const BUCKET = 'portfolio-media'
export const LIMITS = {
  imageMB: 15, // before client-side optimisation
  videoMB: Number(import.meta.env.VITE_MAX_VIDEO_MB) || 50, // must not exceed the bucket / Supabase plan limit
  imageTypes: ['image/jpeg', 'image/png', 'image/webp'],
  videoTypes: ['video/mp4', 'video/webm'],
}

// ------------------------------------------------------------------------- types ----
export type Division = { id: string; slug: DivisionSlug; name: string; tagline: string | null; position: number }
export type Category = { id: string; division_id: string; slug: string; name: string; position: number; is_active: boolean }
export type Media = {
  id: string; kind: 'image' | 'video'; source: 'upload' | 'website_preview' | 'screenshot' | 'ai_generated' | 'external'
  bucket: string | null; storage_path: string | null; url: string; file_name: string | null; mime_type: string | null
  size_bytes: number | null; width: number | null; height: number | null; alt_text: string | null; created_at: string
}
export type Status = 'draft' | 'published' | 'archived'
export type ProjectDraft = {
  id?: string; title: string; slug: string; slugTouched?: boolean; division_id: string; category_id: string | null; entry_type: EntryType
  short_description: string; full_description: string; problem_statement: string; solution_overview: string
  key_features: string[]; technologies: string[]; project_type: string; client_name: string; project_date: string
  cover_media_id: string | null; cover_image_url: string | null; gallery: Media[]
  website_url: string; demo_url: string; github_url: string; video_url: string; website_preview: (WebsitePreview & { fetchedAt?: string }) | null
  result: CompetitionResult | null; location: string
  status: Status; is_featured: boolean; display_order: number; seo_title: string; seo_description: string
  is_legacy_static?: boolean; updated_at?: string; published_at?: string | null
}
export type ProjectListItem = {
  id: string; title: string; slug: string; status: Status; is_featured: boolean; display_order: number; entry_type: EntryType
  updated_at: string; published_at: string | null; cover_image_url: string | null; website_preview: WebsitePreview | null
  project_type: string | null; client_name: string | null; video_url: string | null; result: CompetitionResult | null; project_date: string | null; short_description: string | null
  division: { slug: DivisionSlug; name: string }; category: { name: string } | null; cover: { url: string; kind: string } | null
}
export type Activity = { id: number; action: string; entity_type: string; entity_id: string | null; summary: string | null; details?: Record<string, unknown> | null; created_at: string }

/** The content type each branch publishes (the database enforces the same mapping). */
export const DEFAULT_TYPE: Record<DivisionSlug, EntryType> = { agency: 'website', innovation: 'product', team: 'competition', community: 'activity' }
export const TYPE_DIVISION: Record<EntryType, DivisionSlug> = { visual: 'agency', video: 'agency', website: 'agency', product: 'innovation', competition: 'team', activity: 'community' }

export const emptyDraft = (division_id = '', entry_type: EntryType = 'product'): ProjectDraft => ({
  title: '', slug: '', division_id, category_id: null, entry_type, short_description: '', full_description: '', problem_statement: '',
  solution_overview: '', key_features: [], technologies: [], project_type: '', client_name: '', project_date: '',
  cover_media_id: null, cover_image_url: null, gallery: [], website_url: '', demo_url: '', github_url: '', video_url: '', website_preview: null,
  result: null, location: '', status: 'draft', is_featured: false, display_order: 0, seo_title: '', seo_description: '',
})

// ----------------------------------------------------------------------- helpers ----
export function slugify(s: string): string {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '') || 'project'
}
export function normalizeUrlInput(s: string): string {
  const v = s.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}
export function isValidHttpUrl(s: string): boolean {
  if (!s) return true
  try { const u = new URL(s); return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.') } catch { return false }
}
export function friendlyError(e: unknown): string {
  const err = e as { message?: string; code?: string; details?: string }
  const m = err?.message || String(e)
  if (err?.code === '42501' || /row-level security|not authorized|permission denied/i.test(m)) return 'You do not have permission to do this. Is your account listed in admin_users?'
  if (err?.code === '23514' || /violates check constraint/i.test(m)) return 'Some values are not valid (check URLs and field lengths).'
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Network error. Check your connection and try again.'
  if (/JWT expired|invalid JWT/i.test(m)) return 'Your session expired. Please sign in again.'
  return m.length > 220 ? m.slice(0, 220) + '…' : m
}
const like = (q: string) => `%${q.replace(/[%_\\,()]/g, ' ').trim()}%`

// ------------------------------------------------------------------- taxonomies ----
export async function loadTaxonomy(): Promise<{ divisions: Division[]; categories: Category[] }> {
  const [d, c] = await Promise.all([
    sb().from('ecosystem_divisions').select('*').order('position'),
    sb().from('portfolio_categories').select('*').order('position'),
  ])
  if (d.error) throw d.error
  if (c.error) throw c.error
  return { divisions: d.data as Division[], categories: c.data as Category[] }
}
export async function saveCategory(c: Partial<Category> & { division_id: string; name: string }) {
  const row = { division_id: c.division_id, name: c.name.trim(), slug: c.slug?.trim() || slugify(c.name), position: c.position ?? 0, is_active: c.is_active ?? true }
  const q = c.id ? sb().from('portfolio_categories').update(row).eq('id', c.id) : sb().from('portfolio_categories').insert(row)
  const { error } = await q
  if (error) throw error
}
export async function deleteCategory(id: string) {
  const { error } = await sb().from('portfolio_categories').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------- projects ----
const LIST_SELECT = 'id,title,slug,status,is_featured,display_order,entry_type,updated_at,published_at,cover_image_url,website_preview,project_type,client_name,video_url,result,project_date,short_description,division:ecosystem_divisions!inner(slug,name),category:portfolio_categories(name),cover:portfolio_media!portfolio_projects_cover_media_fk(url,kind)'

export async function listProjects(o: { division?: DivisionSlug; type?: EntryType; status?: Status | ''; q?: string; page?: number; pageSize?: number; sort?: 'updated' | 'order' }) {
  const size = o.pageSize ?? 20, page = o.page ?? 0
  let q = sb().from('portfolio_projects').select(LIST_SELECT, { count: 'exact' })
  if (o.division) q = q.eq('division.slug', o.division)
  if (o.type) q = q.eq('entry_type', o.type)
  if (o.status) q = q.eq('status', o.status)
  if (o.q?.trim()) q = q.or(`title.ilike.${like(o.q)},short_description.ilike.${like(o.q)},client_name.ilike.${like(o.q)}`)
  q = o.sort === 'order' ? q.order('display_order').order('updated_at', { ascending: false }) : q.order('updated_at', { ascending: false })
  const { data, error, count } = await q.range(page * size, page * size + size - 1)
  if (error) throw error
  return { items: (data ?? []) as unknown as ProjectListItem[], total: count ?? 0 }
}

export async function getProject(id: string): Promise<ProjectDraft> {
  const { data, error } = await sb().from('portfolio_projects')
    .select('*,gallery:portfolio_project_media(position,media:portfolio_media(*)),technologies:portfolio_project_technologies(name,position)')
    .eq('id', id).single()
  if (error) throw error
  const r = data as Record<string, any>
  return {
    id: r.id, title: r.title, slug: r.slug, slugTouched: true, division_id: r.division_id, category_id: r.category_id, entry_type: r.entry_type ?? 'product',
    short_description: r.short_description ?? '', full_description: r.full_description ?? '', problem_statement: r.problem_statement ?? '',
    solution_overview: r.solution_overview ?? '', key_features: r.key_features ?? [],
    technologies: [...(r.technologies ?? [])].sort((a: any, b: any) => a.position - b.position).map((t: any) => t.name),
    project_type: r.project_type ?? '', client_name: r.client_name ?? '', project_date: r.project_date ?? '',
    cover_media_id: r.cover_media_id, cover_image_url: r.cover_image_url,
    gallery: [...(r.gallery ?? [])].sort((a: any, b: any) => a.position - b.position).map((g: any) => g.media).filter(Boolean),
    website_url: r.website_url ?? '', demo_url: r.demo_url ?? '', github_url: r.github_url ?? '', video_url: r.video_url ?? '', website_preview: r.website_preview,
    result: r.result ?? null, location: r.location ?? '',
    status: r.status, is_featured: r.is_featured, display_order: r.display_order, seo_title: r.seo_title ?? '', seo_description: r.seo_description ?? '',
    is_legacy_static: r.is_legacy_static, updated_at: r.updated_at, published_at: r.published_at,
  }
}
export async function getEntryType(id: string): Promise<EntryType> {
  const { data, error } = await sb().from('portfolio_projects').select('entry_type').eq('id', id).single()
  if (error) throw error
  return (data as { entry_type: EntryType }).entry_type
}

/** Client-side validation mirrors the database constraints (the database is the final authority).
 *  Each content type only requires what it really needs. */
export function validateDraft(d: ProjectDraft, forPublish: boolean): string[] {
  const e: string[] = []
  const t = d.entry_type
  if (!d.title.trim()) e.push(t === 'visual' ? 'Add a name for this visual.' : 'Add a title.')
  if (d.title.length > 200) e.push('The title is too long (max 200 characters).')
  if (!d.division_id) e.push('Choose a branch.')
  if (d.short_description.length > 600) e.push('The short description is too long (max 600 characters).')
  if (d.seo_title.length > 120) e.push('The SEO title is too long (max 120 characters).')
  if (d.seo_description.length > 320) e.push('The SEO description is too long (max 320 characters).')
  if (d.location.length > 120) e.push('The place is too long (max 120 characters).')
  for (const [k, label] of [['website_url', 'Website URL'], ['demo_url', 'Demo URL'], ['github_url', 'GitHub URL'], ['video_url', 'Video link']] as const)
    if (d[k] && !isValidHttpUrl(normalizeUrlInput(d[k]))) e.push(`${label} must be a valid http(s) address.`)
  const hasImage = !!(d.cover_media_id || d.cover_image_url || d.gallery.some(m => m.kind === 'image'))
  if (forPublish) {
    if (t === 'visual' && !hasImage) e.push('Add the image of this visual before publishing.')
    if (t === 'video' && !d.video_url.trim() && !d.gallery.some(m => m.kind === 'video')) e.push('Add the video link (or upload the video file) before publishing.')
    if (t === 'website' && !d.website_url.trim()) e.push('Add the website address before publishing.')
    if (t === 'competition' && !d.result) e.push('Choose the exact result before publishing (participation, selection, finalist…).')
    if ((t === 'product' || t === 'website' || t === 'competition' || t === 'activity') && !d.short_description.trim()) e.push('Add a short description before publishing (it appears on the portfolio card).')
  }
  return e
}

export async function saveProject(d: ProjectDraft): Promise<string> {
  // Videos: the uploaded file (if any) is the cover; a link goes to video_url.
  const videoFile = d.entry_type === 'video' ? d.gallery.find(m => m.kind === 'video') : undefined
  const payload = {
    id: d.id ?? null, title: d.title.trim(), slug: slugify(d.slug || d.title), division_id: d.division_id, category_id: d.category_id, entry_type: d.entry_type,
    short_description: d.short_description, full_description: d.full_description, problem_statement: d.problem_statement,
    solution_overview: d.solution_overview, key_features: d.key_features, technologies: d.technologies, project_type: d.project_type,
    client_name: d.client_name, project_date: d.project_date || null, cover_media_id: d.cover_media_id ?? videoFile?.id ?? null, cover_image_url: d.cover_image_url,
    website_url: normalizeUrlInput(d.website_url), demo_url: normalizeUrlInput(d.demo_url), github_url: normalizeUrlInput(d.github_url),
    video_url: normalizeUrlInput(d.video_url), result: d.entry_type === 'competition' ? d.result : null, location: d.location,
    website_preview: d.website_preview, status: d.status, is_featured: d.is_featured, display_order: d.display_order,
    seo_title: d.seo_title, seo_description: d.seo_description, gallery: d.gallery.map(m => m.id),
  }
  const { data, error } = await sb().rpc('save_portfolio_project', { payload })
  if (error) throw error
  return data as string
}

export async function setProjectStatus(id: string, status: Status) {
  const { error } = await sb().from('portfolio_projects').update({ status }).eq('id', id)
  if (error) throw error
}
export async function setManyStatus(ids: string[], status: Status) {
  if (!ids.length) return
  const { error } = await sb().from('portfolio_projects').update({ status }).in('id', ids)
  if (error) throw error
}
export async function deleteMany(ids: string[]) {
  if (!ids.length) return
  const { error } = await sb().from('portfolio_projects').delete().in('id', ids)
  if (error) throw error
}
/** Turns a file name into a readable title: "1_flyer service-final.jpg" → "Flyer service final". */
export function titleFromFile(name: string): string {
  const t = name.replace(/\.[^.]+$/, '').replace(/^\d+_/, '').replace(/[_-]+/g, ' ').replace(/\s*(copie|copy)$/i, '').replace(/\s+/g, ' ').trim()
  if (!t || /^\d+$/.test(t) || /^img|^whatsapp image|^screenshot/i.test(t)) return 'Visual'
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 120)
}
export async function setProjectFlags(id: string, patch: { is_featured?: boolean; display_order?: number }) {
  const { error } = await sb().from('portfolio_projects').update(patch).eq('id', id)
  if (error) throw error
}
export async function deleteProject(id: string) {
  const { error } = await sb().from('portfolio_projects').delete().eq('id', id)
  if (error) throw error
}

// ------------------------------------------------------------------------- stats ----
export async function loadStats(divisions: Division[]) {
  const count = async (build: (q: any) => any) => {
    const { count, error } = await build(sb().from('portfolio_projects').select('id', { count: 'exact', head: true }))
    if (error) throw error
    return count ?? 0
  }
  const media = async (kind: string) => {
    const { count, error } = await sb().from('portfolio_media').select('id', { count: 'exact', head: true }).eq('kind', kind)
    if (error) throw error
    return count ?? 0
  }
  const id = (slug: string) => divisions.find(d => d.slug === slug)?.id ?? '00000000-0000-0000-0000-000000000000'
  const byType = (t: EntryType) => count(q => q.eq('entry_type', t).neq('status', 'archived'))
  const [total, agency, innovation, team, community, published, drafts, images, videos, visual, video, website, product, competition, activity] = await Promise.all([
    count(q => q), count(q => q.eq('division_id', id('agency'))), count(q => q.eq('division_id', id('innovation'))),
    count(q => q.eq('division_id', id('team'))), count(q => q.eq('division_id', id('community'))),
    count(q => q.eq('status', 'published')), count(q => q.eq('status', 'draft')), media('image'), media('video'),
    byType('visual'), byType('video'), byType('website'), byType('product'), byType('competition'), byType('activity'),
  ])
  return { total, agency, innovation, team, community, published, drafts, images, videos, types: { visual, video, website, product, competition, activity } as Record<EntryType, number> }
}
/** Entries per content type (archived ones excluded), for tab counters. */
export async function countTypes(types: EntryType[]): Promise<Partial<Record<EntryType, number>>> {
  const res = await Promise.all(types.map(async t => {
    const { count, error } = await sb().from('portfolio_projects').select('id', { count: 'exact', head: true }).eq('entry_type', t).neq('status', 'archived')
    if (error) throw error
    return [t, count ?? 0] as const
  }))
  return Object.fromEntries(res)
}
export async function loadActivity(limit = 12): Promise<Activity[]> {
  const { data, error } = await sb().from('admin_activity_logs').select('id,action,entity_type,entity_id,summary,details,created_at').order('created_at', { ascending: false }).limit(limit)
  if (error) throw error
  return data as Activity[]
}

// ---------------------------------------------------------------------- requests ----
export type RequestKind = 'consultation' | 'team' | 'community'
export type RequestStatus = 'new' | 'reviewing' | 'contacted' | 'scheduled' | 'accepted' | 'declined' | 'done' | 'archived'
export type InboundRequest = {
  id: string; kind: RequestKind; reference: string; status: RequestStatus; full_name: string; email: string | null; phone: string | null
  topic: string | null; message: string | null; details: { level?: string; interests?: string[]; language?: string; page?: string }
  preferred_date: string | null; preferred_time: string | null; scheduled_at: string | null; admin_notes: string | null
  created_at: string; updated_at: string
}
export async function listRequests(o: { kind?: RequestKind | ''; status?: RequestStatus | 'open' | ''; q?: string; page?: number; pageSize?: number }) {
  const size = o.pageSize ?? 30, page = o.page ?? 0
  let q = sb().from('inbound_requests').select('*', { count: 'exact' }).order('created_at', { ascending: false })
  if (o.kind) q = q.eq('kind', o.kind)
  if (o.status === 'open') q = q.not('status', 'in', '(declined,done,archived)')
  else if (o.status) q = q.eq('status', o.status)
  if (o.q?.trim()) q = q.or(`full_name.ilike.${like(o.q)},email.ilike.${like(o.q)},phone.ilike.${like(o.q)},reference.ilike.${like(o.q)},topic.ilike.${like(o.q)}`)
  const { data, error, count } = await q.range(page * size, page * size + size - 1)
  if (error) throw error
  return { items: (data ?? []) as InboundRequest[], total: count ?? 0 }
}
export async function getRequest(id: string): Promise<InboundRequest> {
  const { data, error } = await sb().from('inbound_requests').select('*').eq('id', id).single()
  if (error) throw error
  return data as InboundRequest
}
export async function updateRequest(id: string, patch: Partial<Pick<InboundRequest, 'status' | 'admin_notes' | 'scheduled_at'>>) {
  const { data: u } = await sb().auth.getUser()
  const { data, error } = await sb().from('inbound_requests').update({ ...patch, handled_by: u.user?.id ?? null }).eq('id', id).select('*').single()
  if (error) throw error
  return data as InboundRequest
}
export async function deleteRequest(id: string) {
  const { error } = await sb().from('inbound_requests').delete().eq('id', id)
  if (error) throw error
}
/** Number of NEW (unhandled) requests per kind, for the sidebar and dashboard badges. */
export async function countNewRequests(): Promise<Record<RequestKind, number>> {
  const one = async (kind: RequestKind) => {
    const { count, error } = await sb().from('inbound_requests').select('id', { count: 'exact', head: true }).eq('kind', kind).eq('status', 'new')
    if (error) throw error
    return count ?? 0
  }
  const [consultation, team, community] = await Promise.all([one('consultation'), one('team'), one('community')])
  return { consultation, team, community }
}

// ------------------------------------------------------------------------- media ----
export function validateFile(f: File): string | null {
  const isImg = LIMITS.imageTypes.includes(f.type), isVid = LIMITS.videoTypes.includes(f.type)
  if (!isImg && !isVid) return `${f.name}: unsupported format. Use JPG, PNG, WEBP, MP4 or WEBM.`
  if (isImg && f.size > LIMITS.imageMB * 1048576) return `${f.name}: images must be under ${LIMITS.imageMB} MB.`
  if (isVid && f.size > LIMITS.videoMB * 1048576) return `${f.name}: videos must be under ${LIMITS.videoMB} MB (compress it or use a YouTube/Vimeo link).`
  return null
}

/** Resizes very large images to max 2400px and re-encodes as WebP. Returns dimensions too. */
export async function optimizeImage(f: File): Promise<{ blob: Blob; width: number; height: number; type: string }> {
  const bmp = await createImageBitmap(f)
  const { width, height } = bmp
  const MAX = 2400
  if (width <= MAX && height <= MAX && f.size <= 1_500_000) { bmp.close(); return { blob: f, width, height, type: f.type } }
  const scale = Math.min(1, MAX / Math.max(width, height))
  const w = Math.round(width * scale), h = Math.round(height * scale)
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h); bmp.close()
  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/webp', 0.86))
  if (!blob || blob.size >= f.size) return { blob: f, width, height, type: f.type } // keep the original if re-encoding didn't help
  return { blob, width: w, height: h, type: 'image/webp' }
}
function videoDims(f: Blob): Promise<{ width: number | null; height: number | null }> {
  return new Promise(res => {
    const v = document.createElement('video'); const url = URL.createObjectURL(f)
    const done = (w: number | null, h: number | null) => { URL.revokeObjectURL(url); res({ width: w, height: h }) }
    v.preload = 'metadata'; v.onloadedmetadata = () => done(v.videoWidth || null, v.videoHeight || null); v.onerror = () => done(null, null)
    setTimeout(() => done(null, null), 5000); v.src = url
  })
}
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm' }

async function accessToken(): Promise<string> {
  const { data } = await sb().auth.getSession()
  if (!data.session) throw new Error('Your session expired. Please sign in again.')
  return data.session.access_token
}

/** Upload straight to Supabase Storage with XHR so we get real progress events. */
function xhrUpload(path: string, body: Blob, contentType: string, token: string, upsert: boolean, onProgress?: (p: number) => void, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Upload cancelled', 'AbortError'))
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${SB_URL}/storage/v1/object/${BUCKET}/${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', SB_KEY)
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.setRequestHeader('cache-control', 'max-age=31536000')
    xhr.setRequestHeader('x-upsert', upsert ? 'true' : 'false')
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(e.loaded / e.total) }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let msg = `Upload failed (HTTP ${xhr.status})`
      try { const j = JSON.parse(xhr.responseText); msg = j.message || j.error || msg } catch { /* keep default */ }
      if (xhr.status === 413 || /maximum allowed size|too large/i.test(msg)) msg = 'The file is larger than the storage limit.'
      if (xhr.status === 403 || /row-level security/i.test(msg)) msg = 'Storage refused the upload: your account is not an administrator.'
      reject(new Error(msg))
    }
    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
    signal?.addEventListener('abort', () => xhr.abort())
    xhr.send(body)
  })
}
const publicUrl = (path: string) => sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl

export async function uploadMedia(file: File, opts: { source?: Media['source']; alt?: string; onProgress?: (p: number) => void; signal?: AbortSignal } = {}): Promise<Media> {
  const err = validateFile(file); if (err) throw new Error(err)
  const kind: Media['kind'] = file.type.startsWith('video/') ? 'video' : 'image'
  const prepared = kind === 'image' ? await optimizeImage(file) : { blob: file as Blob, type: file.type, ...(await videoDims(file)) }
  if (kind === 'video' && file.size > LIMITS.videoMB * 1048576) throw new Error(`Video too large (max ${LIMITS.videoMB} MB).`)
  const now = new Date()
  const path = `${kind}s/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${EXT[prepared.type] ?? 'bin'}`
  await xhrUpload(path, prepared.blob, prepared.type, await accessToken(), false, opts.onProgress, opts.signal)
  const { data, error } = await sb().from('portfolio_media').insert({
    kind, source: opts.source ?? 'upload', bucket: BUCKET, storage_path: path, url: publicUrl(path), file_name: file.name.slice(0, 255),
    mime_type: prepared.type, size_bytes: prepared.blob.size, width: prepared.width, height: prepared.height, alt_text: opts.alt ?? null,
  }).select('*').single()
  if (error) { await sb().storage.from(BUCKET).remove([path]); throw error }
  return data as Media
}

export async function replaceMediaFile(m: Media, file: File, onProgress?: (p: number) => void): Promise<Media> {
  if (!m.storage_path) throw new Error('External media cannot be replaced with a file.')
  const err = validateFile(file); if (err) throw new Error(err)
  const kind = file.type.startsWith('video/') ? 'video' : 'image'
  if (kind !== m.kind) throw new Error(`Replace an ${m.kind} with another ${m.kind}.`)
  const prepared = kind === 'image' ? await optimizeImage(file) : { blob: file as Blob, type: file.type, ...(await videoDims(file)) }
  await xhrUpload(m.storage_path, prepared.blob, prepared.type, await accessToken(), true, onProgress)
  const { data, error } = await sb().from('portfolio_media').update({
    url: `${publicUrl(m.storage_path)}?v=${Date.now()}`, file_name: file.name.slice(0, 255), mime_type: prepared.type,
    size_bytes: prepared.blob.size, width: prepared.width, height: prepared.height,
  }).eq('id', m.id).select('*').single()
  if (error) throw error
  return data as Media
}

export async function addExternalVideo(url: string, alt?: string): Promise<Media> {
  const u = normalizeUrlInput(url)
  if (!isValidHttpUrl(u)) throw new Error('Enter a valid video URL (YouTube, Vimeo or a direct .mp4 link).')
  const { data, error } = await sb().from('portfolio_media').insert({ kind: 'video', source: 'external', url: u, file_name: u.slice(0, 255), alt_text: alt ?? null }).select('*').single()
  if (error) throw error
  return data as Media
}

export async function updateMediaAlt(id: string, alt: string) {
  const { error } = await sb().from('portfolio_media').update({ alt_text: alt.slice(0, 300) || null }).eq('id', id)
  if (error) throw error
}

export async function listMedia(o: { kind?: 'image' | 'video' | ''; source?: string; q?: string; projectId?: string; page?: number; pageSize?: number }) {
  const size = o.pageSize ?? 40, page = o.page ?? 0
  let q = sb().from('portfolio_media').select('*', { count: 'exact' }).order('created_at', { ascending: false })
  if (o.kind) q = q.eq('kind', o.kind)
  if (o.source) q = q.eq('source', o.source)
  if (o.q?.trim()) q = q.ilike('file_name', like(o.q))
  if (o.projectId) {
    const p = await getProject(o.projectId)
    const ids = [...p.gallery.map(m => m.id), ...(p.cover_media_id ? [p.cover_media_id] : [])]
    if (!ids.length) return { items: [], total: 0 }
    q = q.in('id', ids)
  }
  const { data, error, count } = await q.range(page * size, page * size + size - 1)
  if (error) throw error
  return { items: data as Media[], total: count ?? 0 }
}

export type Usage = { project_id: string; title: string; status: Status; as_cover: boolean }
export async function mediaUsage(id: string): Promise<Usage[]> {
  const { data, error } = await sb().rpc('media_usage', { m_id: id })
  if (error) throw error
  return data as Usage[]
}
export async function deleteMedia(m: Media) {
  if (m.storage_path) {
    const { error } = await sb().storage.from(m.bucket ?? BUCKET).remove([m.storage_path])
    if (error) throw error
  }
  const { error } = await sb().from('portfolio_media').delete().eq('id', m.id)
  if (error) throw error
}

// -------------------------------------------------------------- server functions ----
export class ApiError extends Error { constructor(message: string, public status: number, public code?: string) { super(message) } }
async function api<T>(path: string, init: { method?: string; body?: unknown; binary?: boolean } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`/api/${path}`, {
      method: init.method ?? 'POST',
      headers: { Authorization: `Bearer ${await accessToken()}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    })
  } catch { throw new ApiError('Could not reach the server. Check your connection.', 0) }
  if (!r.ok) {
    const j = await r.json().catch(() => null) as { error?: string; code?: string } | null
    throw new ApiError(j?.error ?? (r.status === 404 ? 'Server functions are not running. Use `npm run dev` or deploy to Vercel.' : `Server error (${r.status})`), r.status, j?.code)
  }
  return (init.binary ? await r.blob() : await r.json()) as T
}
export type ServerStatus = { ai: { configured: boolean; provider: string; model: string | null }; image: { configured: boolean; provider: string | null }; screenshot: { configured: boolean } }
export const getServerStatus = () => api<ServerStatus>('status', { method: 'GET' })

export type SitePreviewResult = {
  metadata: { url: string; title: string | null; description: string | null; siteName: string | null; image: string | null; imageAlt: string | null; favicon: string | null; themeColor: string | null; headings: string[]; textExcerpt: string }
  finalUrl: string; fetchedAt: string; screenshotAvailable: boolean; warnings: string[]
}
export const fetchSitePreview = (url: string) => api<SitePreviewResult>('site-preview', { body: { url } })
export async function importRemoteImage(mode: 'image' | 'screenshot', url: string, source: Media['source'], alt: string, onProgress?: (p: number) => void) {
  const blob = await api<Blob>('media-proxy', { body: { mode, url }, binary: true })
  const ext = EXT[blob.type] ?? 'jpg'
  if (!LIMITS.imageTypes.includes(blob.type)) throw new Error('The image format is not supported (GIF and others are not accepted).')
  return uploadMedia(new File([blob], `${mode === 'screenshot' ? 'screenshot' : 'website-preview'}.${ext}`, { type: blob.type }), { source, alt, onProgress })
}

export type AiAction = 'draft_from_brief' | 'analyze_website' | 'generate_title' | 'improve_description' | 'short_description' | 'full_description' | 'seo' | 'suggest_categories' | 'analyze_project' | 'rewrite'
export type AiDraft = {
  title: string; short_description: string; full_description: string; problem_statement: string | null; solution_overview: string | null
  key_features: string[]; technologies: string[]; suggested_division: DivisionSlug | null; suggested_category: string | null
  project_type: string | null; client_name: string | null; seo_title: string; seo_description: string
  missing_information: string[]; evidence: { claim: string; source_quote: string }[]
}
export function aiRequest<T>(body: { action: AiAction; brief?: string; field?: string; project?: Record<string, unknown>; website?: Record<string, unknown>; categories?: { division: string; slug: string; name: string }[]; project_id?: string }) {
  return api<{ result: T; provider: string; model: string }>('ai', { body })
}
export async function aiGenerateImage(body: { title: string; short_description: string; division: string; category: string; direction: string }) {
  const r = await api<{ b64: string; mime: string }>('ai-image', { body })
  const bytes = Uint8Array.from(atob(r.b64), c => c.charCodeAt(0))
  return new File([bytes], 'ai-cover.png', { type: r.mime })
}
