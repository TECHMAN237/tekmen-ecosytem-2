// LOCAL PREVIEW ONLY. When `npm run dev` runs without Supabase variables, the dashboard runs against
// this in-memory fake backend so it can be explored without any account or key.
// `DEMO` is false in every production build (import.meta.env.DEV), so this file is dropped from the bundle.
// Nothing here is saved: reloading the page resets the sample data.
import { backendConfigured, fallbackProjects } from '../lib/portfolio'

export const DEMO = import.meta.env.DEV && import.meta.env.MODE !== 'test' && typeof window !== 'undefined' && !backendConfigured
export const DEMO_URL = 'https://demo.tekmen.local'
export const DEMO_KEY = 'demo-anon-key'

type Row = Record<string, any>
const uid = () => crypto.randomUUID()
const nowIso = () => new Date().toISOString()
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(data === undefined ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } })
const pgError = (message: string, code = 'P0001', status = 400) => json({ message, code, details: null, hint: null }, status)

// ------------------------------------------------------------------------ store ----
function seed() {
  const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
  const divisions = [
    ['agency', 'TEKMEN Agency', 'Digital Presence & Creative Services'], ['innovation', 'TEKMEN Innovation Solutions', 'Technology Solutions'],
    ['team', 'TEKMEN Team', 'Competitive Innovation'], ['community', 'TEKMEN Community', 'Technology Community & Talent'],
  ].map(([slug, name, tagline], i) => ({ id: `d-${slug}`, slug, name, tagline, position: i + 1, created_at: ago(500) }))
  const cats: [string, string, string][] = [
    ['agency', 'graphic-design', 'Graphic Design'], ['agency', 'branding', 'Branding'], ['agency', 'video-editing', 'Video Editing'], ['agency', 'web-development', 'Web Development'], ['agency', 'digital-marketing', 'Digital Marketing'],
    ['innovation', 'web-apps', 'Web Apps'], ['innovation', 'mobile-apps', 'Mobile Apps'], ['innovation', 'ai', 'AI'], ['innovation', 'iot', 'IoT'], ['innovation', 'digital-platforms', 'Digital Platforms'],
    ['team', 'hackathons', 'Hackathons'], ['team', 'competitions', 'Competitions'], ['team', 'events', 'Events'], ['team', 'achievements', 'Achievements'],
    ['community', 'community-projects', 'Community Projects'], ['community', 'events', 'Events'], ['community', 'initiatives', 'Initiatives'], ['community', 'collaborations', 'Collaborations'],
  ]
  const categories = cats.map(([d, slug, name], i) => ({ id: `c-${d}-${slug}`, division_id: `d-${d}`, slug, name, position: i, is_active: true, created_at: ago(500) }))
  const mediaFiles = ['flyer-service', 'festival', 'jeunesse', 'xmas', 'pub', 'video', 'website', 'nationale', 'raydar13', 'recruit']
  const media: Row[] = mediaFiles.map((n, i) => ({ id: `m-${n}`, kind: 'image', source: 'upload', bucket: 'portfolio-media', storage_path: `seed/${n}.jpg`, url: `/img/real/${n}.jpg`,
    file_name: `${n}.jpg`, mime_type: 'image/jpeg', size_bytes: 180_000 + i * 23_000, width: null, height: null, alt_text: null, created_at: ago(200 - i * 10), updated_at: ago(200 - i * 10) }))
  const catSlug: Record<string, string> = { IoT: 'iot', 'Mobile Apps': 'mobile-apps', AI: 'ai', 'Digital Platforms': 'digital-platforms' }
  const projects: Row[] = fallbackProjects.map((p, i) => ({
    id: `p-${p.slug}`, title: p.title, slug: p.slug, short_description: p.short_description, full_description: null, problem_statement: null, solution_overview: null, key_features: [],
    division_id: 'd-innovation', category_id: `c-innovation-${catSlug[p.category?.name ?? ''] ?? 'digital-platforms'}`, project_type: null, cover_media_id: null, cover_image_url: p.cover_image_url,
    website_url: null, demo_url: null, github_url: null, client_name: null, project_date: null, status: 'published', is_featured: i === 0, display_order: i + 1, seo_title: null, seo_description: null,
    website_preview: null, is_legacy_static: true, created_at: ago(300), updated_at: ago(48 + i * 20), published_at: ago(300),
  }))
  const technologies: Row[] = fallbackProjects.flatMap(p => p.technologies.map(t => ({ project_id: `p-${p.slug}`, name: t.name, position: t.position })))
  projects.push(
    { ...projects[0], id: 'p-sample-poster', slug: 'sample-festival-poster', title: 'Sample: festival poster series', short_description: 'Demo entry using real Agency posters. Edit or delete it freely.',
      division_id: 'd-agency', category_id: 'c-agency-graphic-design', cover_image_url: null, cover_media_id: 'm-festival', status: 'draft', is_featured: false, is_legacy_static: false, published_at: null, updated_at: ago(3) },
    { ...projects[0], id: 'p-sample-campaign', slug: 'sample-social-campaign', title: 'Sample: social media campaign', short_description: 'Demo entry showing a published Agency project with a gallery.',
      division_id: 'd-agency', category_id: 'c-agency-digital-marketing', cover_image_url: null, cover_media_id: 'm-pub', status: 'published', is_featured: false, is_legacy_static: false, updated_at: ago(1) },
  )
  const links: Row[] = [['p-sample-poster', 'm-festival'], ['p-sample-poster', 'm-jeunesse'], ['p-sample-poster', 'm-nationale'], ['p-sample-campaign', 'm-pub'], ['p-sample-campaign', 'm-recruit']]
    .map(([project_id, media_id], position) => ({ project_id, media_id, position }))
  let n = 0
  const logs: Row[] = [
    ['published', 'project', 'p-sample-campaign', 'Sample: social media campaign', 1], ['updated', 'project', 'p-sample-poster', 'Sample: festival poster series', 3],
    ['uploaded', 'media', 'm-recruit', 'recruit.jpg', 20], ['published', 'project', 'p-ub', 'UB Campus Hub', 60],
  ].map(([action, entity_type, entity_id, summary, h]) => ({ id: ++n, user_id: 'demo-user', action, entity_type, entity_id, summary, details: null, created_at: ago(h as number) }))
  return { divisions, categories, media, projects, technologies, links, logs, history: [] as Row[], blobs: new Map<string, string>(), logId: n }
}
let S: ReturnType<typeof seed>

function log(action: string, entity_type: string, entity_id: string | null, summary: string) {
  S.logs.unshift({ id: ++S.logId, user_id: 'demo-user', action, entity_type, entity_id, summary, details: null, created_at: nowIso() })
}

// ----------------------------------------------------------- PostgREST emulation ----
function expandProject(p: Row): Row {
  const d = S.divisions.find(x => x.id === p.division_id), c = S.categories.find(x => x.id === p.category_id)
  return {
    ...p,
    division: d ? { slug: d.slug, name: d.name } : null,
    category: c ? { slug: c.slug, name: c.name } : null,
    cover: S.media.find(m => m.id === p.cover_media_id) ?? null,
    gallery: S.links.filter(l => l.project_id === p.id).map(l => ({ position: l.position, media: S.media.find(m => m.id === l.media_id) ?? null })),
    technologies: S.technologies.filter(t => t.project_id === p.id).map(t => ({ name: t.name, position: t.position })),
  }
}
function rowsOf(table: string, select: string): Row[] | null {
  switch (table) {
    case 'ecosystem_divisions': return S.divisions
    case 'portfolio_categories': return select.includes('division:') ? S.categories.map(c => ({ ...c, division: { slug: S.divisions.find(d => d.id === c.division_id)?.slug } })) : S.categories
    case 'portfolio_projects': return S.projects.map(expandProject)
    case 'portfolio_media': return S.media
    case 'admin_activity_logs': return S.logs
    case 'ai_generation_history': return S.history
    default: return null
  }
}
const RESERVED = new Set(['select', 'order', 'offset', 'limit', 'columns', 'on_conflict'])
type Cond = { col: string; op: string; val: string }
const parseCond = (col: string, v: string): Cond => { const i = v.indexOf('.'); return { col, op: v.slice(0, i), val: v.slice(i + 1) } }
const get = (r: Row, path: string) => path.split('.').reduce<any>((o, k) => (o == null ? o : o[k]), r)
function test(r: Row, c: Cond): boolean {
  const v = get(r, c.col)
  switch (c.op) {
    case 'eq': return String(v) === c.val
    case 'neq': return String(v) !== c.val
    case 'is': return c.val === 'null' ? v == null : String(v) === c.val
    case 'in': return c.val.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')).includes(String(v))
    case 'ilike': case 'like': {
      const re = new RegExp('^' + c.val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', c.op === 'ilike' ? 'i' : '')
      return re.test(String(v ?? ''))
    }
    default: return true
  }
}
function filters(params: URLSearchParams): ((r: Row) => boolean)[] {
  const out: ((r: Row) => boolean)[] = []
  for (const [k, v] of params) {
    if (RESERVED.has(k)) continue
    if (k === 'or') {
      const parts = v.replace(/^\(|\)$/g, '').split(',').map(s => { const [col, ...rest] = s.split('.'); return parseCond(col, rest.join('.')) })
      out.push(r => parts.some(c => test(r, c)))
    } else { const c = parseCond(k, v); out.push(r => test(r, c)) }
  }
  return out
}
function sortRows(rows: Row[], order: string | null) {
  if (!order) return rows
  const keys = order.split(',').map(s => { const [col, dir] = s.split('.'); return { col, desc: dir === 'desc' } })
  return [...rows].sort((a, b) => {
    for (const k of keys) {
      const x = get(a, k.col), y = get(b, k.col)
      if (x === y) continue
      if (x == null) return 1; if (y == null) return -1
      return (x < y ? -1 : 1) * (k.desc ? -1 : 1)
    }
    return 0
  })
}

// --------------------------------------------------------------------- RPCs ----
function saveProject(p: Row): Response {
  if (!p.title?.trim()) return pgError('null value in column "title"', '23502')
  if (p.category_id && S.categories.find(c => c.id === p.category_id)?.division_id !== p.division_id) return pgError('Category does not belong to the selected division', '23514')
  for (const k of ['website_url', 'demo_url', 'github_url']) if (p[k] && !/^https?:\/\//.test(p[k])) return pgError(`new row violates check constraint "portfolio_projects_${k}_check"`, '23514')
  const base = p.slug || 'project'; let slug = base, n = 1
  while (S.projects.some(x => x.slug === slug && x.id !== p.id)) slug = `${base}-${++n}`
  let row = S.projects.find(x => x.id === p.id)
  const isNew = !row
  const prevStatus = row?.status
  if (!row) { row = { id: uid(), created_at: nowIso(), is_legacy_static: false, published_at: null }; S.projects.unshift(row) }
  const nz = (v: any) => (typeof v === 'string' ? v.trim() || null : v ?? null)
  Object.assign(row, {
    title: p.title.trim(), slug, division_id: p.division_id, category_id: p.category_id || null, short_description: nz(p.short_description), full_description: nz(p.full_description),
    problem_statement: nz(p.problem_statement), solution_overview: nz(p.solution_overview), key_features: (p.key_features ?? []).filter((x: string) => x.trim()),
    project_type: nz(p.project_type), cover_media_id: p.cover_media_id || null, cover_image_url: nz(p.cover_image_url), website_url: nz(p.website_url), demo_url: nz(p.demo_url),
    github_url: nz(p.github_url), client_name: nz(p.client_name), project_date: p.project_date || null, status: p.status || 'draft', is_featured: !!p.is_featured,
    display_order: Number(p.display_order) || 0, seo_title: nz(p.seo_title), seo_description: nz(p.seo_description), website_preview: p.website_preview ?? null, updated_at: nowIso(),
  })
  if (row.status === 'published' && !row.published_at) row.published_at = nowIso()
  S.technologies = S.technologies.filter(t => t.project_id !== row!.id)
  ;[...new Set<string>((p.technologies ?? []).map((t: string) => t.trim()).filter(Boolean))].forEach((name, position) => S.technologies.push({ project_id: row!.id, name, position }))
  S.links = S.links.filter(l => l.project_id !== row!.id)
  ;(p.gallery ?? []).forEach((media_id: string, position: number) => S.links.push({ project_id: row!.id, media_id, position }))
  log(isNew ? (row.status === 'published' ? 'published' : 'created') : row.status === 'published' && prevStatus !== 'published' ? 'published' : prevStatus === 'published' && row.status !== 'published' ? 'unpublished' : 'updated', 'project', row.id, row.title)
  return json(row.id)
}
function mediaUsage(id: string) {
  return [
    ...S.projects.filter(p => p.cover_media_id === id).map(p => ({ project_id: p.id, title: p.title, status: p.status, as_cover: true })),
    ...S.links.filter(l => l.media_id === id).map(l => S.projects.find(p => p.id === l.project_id)).filter(Boolean).map(p => ({ project_id: p!.id, title: p!.title, status: p!.status, as_cover: false })),
  ]
}

// ------------------------------------------------------------------ storage ----
const PUBLIC_PREFIX = `${DEMO_URL}/storage/v1/object/public/portfolio-media/`
const resolveUrl = (u: string) => (u?.startsWith(PUBLIC_PREFIX) ? S.blobs.get(u.slice(PUBLIC_PREFIX.length).split('?')[0]) ?? u : u)

// ------------------------------------------------------------------ handlers ----
function fakeJwt() {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'demo-user', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 86400 * 7 })}.demo`
}
let demoEmail = 'you@tekmen.demo'
const user = () => ({ id: 'demo-user', aud: 'authenticated', role: 'authenticated', email: demoEmail, app_metadata: { provider: 'email' }, user_metadata: {}, created_at: nowIso(), last_sign_in_at: nowIso() })
const session = () => ({ access_token: fakeJwt(), token_type: 'bearer', expires_in: 86400 * 7, expires_at: Math.floor(Date.now() / 1000) + 86400 * 7, refresh_token: 'demo-refresh', user: user() })

async function handleSupabase(req: Request, url: URL): Promise<Response> {
  await wait(120 + Math.random() * 180) // feel like a network
  const m = req.method, p = url.pathname
  const text = m === 'GET' || m === 'HEAD' ? '' : await req.text()
  const body = text ? (() => { try { return JSON.parse(text) } catch { return text } })() : null

  // auth
  if (p === '/auth/v1/token') { if (body?.email) demoEmail = body.email; return json(session()) }
  if (p === '/auth/v1/user') return json(user())
  if (p === '/auth/v1/logout') return new Response(null, { status: 204 })
  if (p === '/auth/v1/recover') return json({})
  if (p.startsWith('/auth/v1/')) return json({})

  // storage
  if (p.startsWith('/storage/v1/object/portfolio-media') && m === 'DELETE') { for (const k of body?.prefixes ?? []) S.blobs.delete(k); return json([]) }

  // rpc
  if (p === '/rest/v1/rpc/is_admin') return json(true)
  if (p === '/rest/v1/rpc/save_portfolio_project') return saveProject(body.payload)
  if (p === '/rest/v1/rpc/media_usage') return json(mediaUsage(body.m_id))

  const table = p.replace('/rest/v1/', '')
  const prefer = req.headers.get('prefer') ?? ''
  const single = (req.headers.get('accept') ?? '').includes('vnd.pgrst.object')
  const conds = filters(url.searchParams)
  const respond = (rows: Row[]) => single ? (rows[0] ? json(rows[0]) : pgError('JSON object requested, multiple (or no) rows returned', 'PGRST116', 406)) : json(rows)

  if (m === 'GET' || m === 'HEAD') {
    const all = rowsOf(table, url.searchParams.get('select') ?? '*')
    if (!all) return json([])
    const matched = sortRows(all.filter(r => conds.every(f => f(r))), url.searchParams.get('order'))
    const offset = Number(url.searchParams.get('offset') ?? 0), limit = Number(url.searchParams.get('limit') ?? matched.length)
    const page = matched.slice(offset, offset + limit)
    const range = { 'content-range': `${page.length ? `${offset}-${offset + page.length - 1}` : '*'}/${matched.length}` }
    if (m === 'HEAD') return new Response(null, { status: 200, headers: range })
    return single ? respond(page) : json(page, 200, range)
  }

  const store: Row[] | null = table === 'portfolio_projects' ? S.projects : table === 'portfolio_media' ? S.media : table === 'portfolio_categories' ? S.categories : table === 'ai_generation_history' ? S.history : null
  if (!store) return json([])
  const returning = prefer.includes('return=representation')

  if (m === 'POST') {
    const items: Row[] = (Array.isArray(body) ? body : [body]).map((b: Row) => ({ id: uid(), created_at: nowIso(), updated_at: nowIso(), ...b }))
    for (const it of items) {
      if (table === 'portfolio_media') { it.url = resolveUrl(it.url); it.alt_text ??= null; log('uploaded', 'media', it.id, it.file_name ?? it.url) }
      if (table === 'portfolio_categories' && S.categories.some(c => c.division_id === it.division_id && c.slug === it.slug)) return pgError('duplicate key value violates unique constraint', '23505', 409)
      store.unshift(it)
    }
    return returning ? respond(items) : new Response(null, { status: 201 })
  }
  const targets = store.filter(r => conds.every(f => f(r)))
  if (m === 'PATCH') {
    for (const r of targets) {
      const before = r.status
      Object.assign(r, body, { updated_at: nowIso() })
      if (table === 'portfolio_media' && body.url) r.url = resolveUrl(body.url)
      if (table === 'portfolio_projects' && body.status && body.status !== before) {
        if (body.status === 'published' && !r.published_at) r.published_at = nowIso()
        log(body.status === 'published' ? 'published' : 'unpublished', 'project', r.id, r.title)
      }
    }
    return returning ? respond(targets) : new Response(null, { status: 204 })
  }
  if (m === 'DELETE') {
    for (const r of targets) {
      store.splice(store.indexOf(r), 1)
      if (table === 'portfolio_projects') { S.links = S.links.filter(l => l.project_id !== r.id); S.technologies = S.technologies.filter(t => t.project_id !== r.id); log('deleted', 'project', r.id, r.title) }
      if (table === 'portfolio_media') { S.links = S.links.filter(l => l.media_id !== r.id); S.projects.forEach(p => { if (p.cover_media_id === r.id) p.cover_media_id = null }); log('deleted', 'media', r.id, r.file_name ?? r.url) }
      if (table === 'portfolio_categories') S.projects.forEach(p => { if (p.category_id === r.id) p.category_id = null })
    }
    return returning ? respond(targets) : new Response(null, { status: 204 })
  }
  return json([])
}

// ------------------------------------------------------------ simulated AI ----
const TECH = ['React Native', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express', 'Supabase', 'Firebase', 'PostgreSQL', 'MongoDB', 'MySQL', 'Python', 'Django', 'Flask', 'Laravel', 'PHP',
  'Flutter', 'Dart', 'Kotlin', 'Swift', 'Expo', 'TypeScript', 'JavaScript', 'Tailwind', 'WordPress', 'Figma', 'Photoshop', 'Illustrator', 'Canva', 'Premiere Pro', 'After Effects', 'CapCut', 'DaVinci Resolve',
  'TensorFlow', 'PyTorch', 'OpenAI', 'Claude', 'Mapbox', 'Google Maps', 'ESP32', 'Arduino', 'Raspberry Pi', 'SIM868', 'Docker', 'AWS', 'Vercel']
const sentences = (t: string) => t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const endDot = (s: string) => (/[.!?]$/.test(s) ? s : s + '.')
const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…')

function guessTitle(text: string): string {
  const named = text.match(/\b(?:called|named|appel[ée]e?)\s+["“']?([A-Z0-9][\w&' -]{1,40}?)["”']?(?=[,.]|\s+(?:is|that|which|and)\b|$)/)
  if (named) return named[1].trim()
  const help = text.match(/\b(?:help|helps|helping|to)\s+(\w+(?:\s+\w+){0,4}?)\s+(?:find|get|manage|book|learn|track|report|buy|sell|discover)\s+(\w+(?:\s+\w+){0,3})/i)
  if (help) return clip(help[3].replace(/\b(for|in|by|with|and)\b.*$/i, '').trim().split(' ').map(cap).join(' ') + ' Finder', 60)
  const first = sentences(text)[0] ?? 'New project'
  return clip(first.replace(/^(this project is|we (built|developed|created|designed|made)|it is|c'est)\s+/i, '').replace(/^(a|an|the)\s+/i, '').split(/\s+/).slice(0, 5).map(cap).join(' '), 60)
}
function classify(t: string): { division: string; category: string } {
  const s = t.toLowerCase()
  const rules: [RegExp, string, string][] = [
    [/hackathon/, 'team', 'hackathons'], [/competition|challenge|award|prize/, 'team', 'competitions'], [/workshop|meetup|community/, 'community', 'community-projects'],
    [/poster|flyer|affiche|graphic/, 'agency', 'graphic-design'], [/logo|brand|identity/, 'agency', 'branding'], [/video|montage|film|reel/, 'agency', 'video-editing'],
    [/campaign|social media|marketing|ads?\b/, 'agency', 'digital-marketing'], [/\biot\b|sensor|device|wearable|esp32|arduino|gps/, 'innovation', 'iot'],
    [/\bai\b|artificial intelligence|machine learning|model|diagnos/, 'innovation', 'ai'], [/mobile app|android|ios|application mobile|react native|flutter/, 'innovation', 'mobile-apps'],
    [/platform|marketplace|plateforme/, 'innovation', 'digital-platforms'], [/web app|web application|application web|dashboard|saas/, 'innovation', 'web-apps'], [/website|site web|landing page/, 'agency', 'web-development'],
  ]
  const hit = rules.find(([re]) => re.test(s))
  return hit ? { division: hit[1], category: hit[2] } : { division: 'innovation', category: 'web-apps' }
}
function draftFrom(source: string, project: Row, website?: Row) {
  const ss = sentences(source)
  const title = project.title || (website?.title ? clip(website.title.split(/[|—–-]/)[0].trim(), 60) : guessTitle(source))
  const short = clip(endDot(ss[0] ?? title), 220)
  const full = [ss.slice(0, 2).join(' '), ss.slice(2).join(' ')].filter(Boolean).map(endDot).join('\n\n') || short
  const features = ss.filter(x => /\b(users?|can|allows?|lets|search|filter|publish|book|track|receive|upload|pay|chat|notif)/i.test(x)).slice(1, 6).map(x => clip(endDot(x.replace(/^(users|they|it|the platform|the app)\s+(can\s+)?/i, s => '').trim().replace(/^./, c => c.toUpperCase())), 110))
  const tech = TECH.filter(t => new RegExp(`(^|[^\\w])${t.replace(/[.+]/g, '\\$&')}([^\\w]|$)`, 'i').test(source)).filter((t, _, a) => !(t === 'React' && a.includes('React Native')))
  const { division, category } = classify(source)
  const problem = ss.find(x => /\b(problem|difficult|struggle|lack|hard to|cannot|can't|need)\b/i.test(x)) ?? null
  const missing = ['(Demo mode) This text comes from a simple local simulator. Connect Claude to get real AI writing.']
  if (!project.website_url && !website) missing.push('Is the project live? Add its website or demo URL.')
  if (!tech.length) missing.push('Which technologies or tools were used?')
  missing.push('Who was it built for (client or users), and are there any results you can share?')
  return {
    title, short_description: short, full_description: full, problem_statement: problem, solution_overview: ss.length > 1 ? endDot(ss[1]) : null,
    key_features: features, technologies: tech, suggested_division: division, suggested_category: category, project_type: /mobile/i.test(source) ? 'Mobile app' : /poster|flyer/i.test(source) ? 'Poster design' : /platform|web/i.test(source) ? 'Web application' : null,
    client_name: null, seo_title: clip(`${title} | TEKMEN`, 60), seo_description: clip(short, 155), missing_information: missing,
    evidence: website?.description ? [{ claim: short, source_quote: website.description }] : [],
  }
}
function polish(t: string) { return sentences(t).map(s => endDot(cap(s.replace(/\s+([,.;:!?])/g, '$1')))).join(' ') }
function mockAi(b: Row) {
  const pr = b.project ?? {}
  const source = [b.brief, pr.full_description, pr.short_description, pr.problem_statement].filter(Boolean).join(' ').trim() || pr.title || ''
  switch (b.action) {
    case 'draft_from_brief': return draftFrom(source, pr)
    case 'analyze_website': return draftFrom([b.website?.description, b.website?.textExcerpt?.slice(0, 600)].filter(Boolean).join(' ') || b.website?.title || '', pr, b.website)
    case 'generate_title': { const g = pr.title || guessTitle(source); return { titles: [g, clip(`${g}: ${classify(source).category.replace(/-/g, ' ')}`, 60), clip(`${g} by TEKMEN`, 60)] } }
    case 'improve_description': return { text: polish(pr.full_description || pr.short_description || '') }
    case 'short_description': return { text: clip(endDot(sentences(source)[0] ?? ''), 220) }
    case 'full_description': return { text: draftFrom(source, pr).full_description }
    case 'seo': { const t = pr.title || guessTitle(source); return { seo_title: clip(`${t} | TEKMEN`, 60), seo_description: clip(pr.short_description || sentences(source)[0] || t, 155) } }
    case 'suggest_categories': { const c = classify(source); return { suggestions: [{ division: c.division, category_slug: c.category, reason: '(Demo) Matched keywords in your description.' }] } }
    case 'analyze_project': return { summary: `(Demo) ${pr.title || 'This project'}: ${clip(pr.short_description || source || 'no description yet', 140)}`,
      strengths: [pr.short_description ? 'Has a short description for the card.' : '', (pr.technologies ?? []).length ? 'Technologies are listed.' : ''].filter(Boolean),
      missing_information: ['Concrete results (users, downloads, client feedback)', pr.website_url ? '' : 'A live link or demo'].filter(Boolean), suggestions: ['Add 3–6 gallery images', 'Fill in the problem and solution sections'] }
    case 'rewrite': return { text: polish(String(pr[b.field ?? 'full_description'] ?? '')) }
    default: return {}
  }
}
function aiImage(title: string): string {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 1024
  const g = c.getContext('2d')!
  let h = 0; for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32)
  g.fillStyle = '#0c1124'; g.fillRect(0, 0, 1536, 1024)
  for (const [col, r] of [['#315FEA', 520], ['#7654E8', 460], ['#5CD6F2', 260]] as const) {
    const x = 200 + rnd() * 1136, y = 150 + rnd() * 724
    const grd = g.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, col + 'cc'); grd.addColorStop(1, col + '00')
    g.fillStyle = grd; g.fillRect(0, 0, 1536, 1024)
  }
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2
  for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rnd() * 1536, rnd() * 1024, 40 + rnd() * 260, 0, Math.PI * 2); g.stroke() }
  g.fillStyle = 'rgba(255,255,255,0.08)'
  for (let x = 0; x < 1536; x += 48) for (let y = 0; y < 1024; y += 48) g.fillRect(x, y, 2, 2)
  return c.toDataURL('image/png').split(',')[1]
}
async function handleApi(req: Request, url: URL): Promise<Response> {
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
  if (url.pathname === '/api/status') return json({ ai: { configured: true, provider: 'demo', model: 'demo simulator (not Claude)' }, image: { configured: true, provider: 'demo' }, screenshot: { configured: false } })
  if (url.pathname === '/api/ai') { await wait(900 + Math.random() * 700); return json({ result: mockAi(body), provider: 'demo', model: 'demo' }) }
  if (url.pathname === '/api/ai-image') { await wait(1500); return json({ b64: aiImage(body.title || 'TEKMEN'), mime: 'image/png', prompt: '(demo)' }) }
  return json({ error: 'Not available in demo mode' }, 404)
}

// ------------------------------------------------------------ installation ----
// Uploads use XMLHttpRequest (for progress events); demo uploads are kept as in-browser blob URLs.
function installXhr() {
  const Real = window.XMLHttpRequest
  class DemoXHR {
    upload: { onprogress: ((e: ProgressEvent) => void) | null } = { onprogress: null }
    status = 0; responseText = ''; readyState = 0
    onload: (() => void) | null = null; onerror: (() => void) | null = null; onabort: (() => void) | null = null
    private url = ''; private method = ''; private headers: Record<string, string> = {}; private aborted = false; private real: XMLHttpRequest | null = null
    open(method: string, url: string) { this.method = method; this.url = url; if (!url.startsWith(DEMO_URL)) { this.real = new Real(); this.real.open(method, url) } }
    setRequestHeader(k: string, v: string) { this.headers[k.toLowerCase()] = v; this.real?.setRequestHeader(k, v) }
    abort() { this.aborted = true; if (this.real) this.real.abort(); else this.onabort?.() }
    async send(body: Blob | null) {
      if (this.real) {
        const r = this.real
        r.upload.onprogress = e => this.upload.onprogress?.(e)
        r.onload = () => { this.status = r.status; this.responseText = r.responseText; this.onload?.() }
        r.onerror = () => this.onerror?.(); r.onabort = () => this.onabort?.()
        return r.send(body)
      }
      const total = body?.size ?? 1
      for (let i = 1; i <= 10; i++) {
        await wait(70 + Math.random() * 60)
        if (this.aborted) return
        this.upload.onprogress?.({ lengthComputable: true, loaded: (total * i) / 10, total } as ProgressEvent)
      }
      const path = new URL(this.url).pathname.replace('/storage/v1/object/portfolio-media/', '')
      const old = S.blobs.get(path); if (old) URL.revokeObjectURL(old)
      if (body) S.blobs.set(path, URL.createObjectURL(body))
      this.status = 200; this.responseText = JSON.stringify({ Key: `portfolio-media/${path}` }); this.readyState = 4
      this.onload?.()
    }
  }
  window.XMLHttpRequest = DemoXHR as unknown as typeof XMLHttpRequest
}

let installed = false
export function installDemo() {
  if (installed) return
  installed = true
  S = seed()
  const realFetch = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    const url = new URL(req.url)
    if (url.origin === DEMO_URL) return handleSupabase(req, url)
    if (url.origin === location.origin && /^\/api\/(status|ai|ai-image)\/?$/.test(url.pathname)) return handleApi(req, url)
    return realFetch(input, init) // /api/site-preview and /api/media-proxy run for real on the dev server
  }
  installXhr()
  console.info('%cTEKMEN admin demo mode', 'font-weight:bold;color:#7654E8', '— sample data in memory, nothing is saved. Add Supabase variables to .env.local to use real data.')
}
