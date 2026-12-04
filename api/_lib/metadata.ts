// Extracts preview metadata from an HTML document. Pure function: no network access.
// Everything returned here is EXTRACTED from the page (never generated), so the UI can label it
// "From the website" separately from AI suggestions.

export type SiteMetadata = {
  url: string
  title: string | null
  description: string | null
  siteName: string | null
  image: string | null
  imageAlt: string | null
  favicon: string | null
  themeColor: string | null
  lang: string | null
  canonical: string | null
  headings: string[]
  textExcerpt: string
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    const k = e.toLowerCase()
    if (k.startsWith('#x')) { const n = parseInt(k.slice(2), 16); return Number.isFinite(n) && n < 0x110000 ? String.fromCodePoint(n) : m }
    if (k.startsWith('#')) { const n = parseInt(k.slice(1), 10); return Number.isFinite(n) && n < 0x110000 ? String.fromCodePoint(n) : m }
    return ENTITIES[k] ?? m
  })
}
const clean = (s: string | null | undefined, max = 500) => {
  if (!s) return null
  const v = decodeEntities(s).replace(/\s+/g, ' ').trim()
  return v ? v.slice(0, max) : null
}

function parseAttrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {}
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
  let m: RegExpExecArray | null
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? ''
  return out
}

function absolute(href: string | null | undefined, base: string): string | null {
  if (!href) return null
  try {
    const u = new URL(decodeEntities(href.trim()), base)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null
  } catch { return null }
}

export function extractMetadata(html: string, pageUrl: string): SiteMetadata {
  const doc = html.slice(0, 1_500_000)
  const head = (doc.match(/<head[\s>][\s\S]*?<\/head>/i)?.[0]) ?? doc.slice(0, 200_000)

  const meta: Record<string, string> = {}
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = parseAttrs(tag)
    const key = (a.property || a.name || a.itemprop || '').toLowerCase()
    if (key && a.content !== undefined && !(key in meta)) meta[key] = a.content
  }
  const links = (head.match(/<link\b[^>]*>/gi) ?? []).map(parseAttrs)
  const baseHref = parseAttrs(head.match(/<base\b[^>]*>/i)?.[0] ?? '').href
  const base = absolute(baseHref, pageUrl) ?? pageUrl

  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
  const icon = links.find(l => /(^|\s)(icon|shortcut icon)(\s|$)/i.test(l.rel || '') && l.href)
    ?? links.find(l => /apple-touch-icon/i.test(l.rel || '') && l.href)
  const canonical = links.find(l => (l.rel || '').toLowerCase() === 'canonical')?.href

  // Visible text for AI analysis: strip scripts/styles/svg/nav/footer, then tags.
  const body = (doc.match(/<body[\s>][\s\S]*$/i)?.[0] ?? doc)
    .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
  const headings = Array.from(body.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi))
    .map(m => clean(m[1].replace(/<[^>]+>/g, ' '), 160)).filter((h): h is string => !!h).slice(0, 20)
  const text = clean(body.replace(/<(br|\/p|\/div|\/li|\/h\d)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' '), 6000) ?? ''

  const image = meta['og:image:secure_url'] || meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || meta['twitter:image:src'] || meta['image']
  return {
    url: pageUrl,
    title: clean(meta['og:title'] || meta['twitter:title'] || titleTag, 200),
    description: clean(meta['og:description'] || meta['description'] || meta['twitter:description'], 600),
    siteName: clean(meta['og:site_name'] || meta['application-name'], 120),
    image: absolute(image, base),
    imageAlt: clean(meta['og:image:alt'] || meta['twitter:image:alt'], 300),
    favicon: absolute(icon?.href, base) ?? absolute('/favicon.ico', base),
    themeColor: clean(meta['theme-color'], 32),
    lang: clean(doc.match(/<html\b[^>]*\blang\s*=\s*["']?([a-zA-Z-]{2,10})/i)?.[1], 10),
    canonical: absolute(canonical, base),
    headings,
    textExcerpt: text,
  }
}
