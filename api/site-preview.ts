// POST /api/site-preview { url }  → metadata EXTRACTED from the public page (title, description,
// Open Graph image, favicon, headings, text excerpt) + whether a screenshot service is configured.
// Admin-only (prevents the endpoint being used as an open proxy).
import { handler, readJson, sendJson, str, HttpError } from './_lib/http.js'
import { requireAdmin } from './_lib/auth.js'
import { safeFetch, normalizeUrl } from './_lib/net.js'
import { extractMetadata } from './_lib/metadata.js'
import { screenshotConfigured } from './_lib/screenshot.js'

export default handler(['POST'], async (req, res) => {
  await requireAdmin(req)
  const body = await readJson<{ url?: string }>(req, 10_000)
  const target = normalizeUrl(str(body.url, 2048))
  const r = await safeFetch(target, { maxBytes: 1_500_000, timeoutMs: 9000, accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' })
  if (r.status === 401 || r.status === 403) throw new HttpError(422, `The website refused automated access (HTTP ${r.status}). You can still fill the details and upload an image manually.`)
  if (r.status === 404) throw new HttpError(422, 'That page was not found (HTTP 404). Check the URL.')
  if (r.status >= 400) throw new HttpError(422, `The website answered with an error (HTTP ${r.status}).`)
  if (!/html|xml/.test(r.contentType) && r.contentType) throw new HttpError(422, `That URL is not a web page (${r.contentType.split(';')[0]}).`)
  const html = r.body.toString('utf8')
  const meta = extractMetadata(html, r.url)
  const spaHint = !meta.description && meta.textExcerpt.length < 200
  sendJson(res, 200, {
    metadata: meta,
    finalUrl: r.url,
    fetchedAt: new Date().toISOString(),
    screenshotAvailable: screenshotConfigured(),
    warnings: [
      ...(r.truncated ? ['The page is very large; only the beginning was read.'] : []),
      ...(spaHint ? ['Very little readable text was found. The site probably renders in the browser with JavaScript, so AI analysis will have little to work with.'] : []),
      ...(!meta.image ? ['The website has no Open Graph preview image.'] : []),
    ],
  })
})
