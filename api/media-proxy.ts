// POST /api/media-proxy { mode: 'image' | 'screenshot', url }
//   image:      downloads a remote image (e.g. a site's Open Graph image) so the browser can store it
//               in Supabase Storage instead of hot-linking a third-party URL.
//   screenshot: captures the website through the configured screenshot service.
// Returns the raw image bytes. Admin-only. Output is magic-byte checked; 10 MB cap.
import { handler, readJson, str, HttpError } from './_lib/http.js'
import { requireAdmin } from './_lib/auth.js'
import { safeFetch, normalizeUrl, sniffImage } from './_lib/net.js'
import { takeScreenshot } from './_lib/screenshot.js'

const MAX = 10 * 1024 * 1024

export default handler(['POST'], async (req, res) => {
  await requireAdmin(req)
  const body = await readJson<{ mode?: string; url?: string }>(req, 10_000)
  const target = normalizeUrl(str(body.url, 2048))
  let out: { body: Buffer; mime: string }
  if (body.mode === 'screenshot') {
    out = await takeScreenshot(target.toString())
  } else if (body.mode === 'image') {
    const r = await safeFetch(target, { maxBytes: MAX + 1, timeoutMs: 12_000, accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8' })
    if (r.status >= 400) throw new HttpError(422, `Could not download the image (HTTP ${r.status}).`)
    if (r.truncated) throw new HttpError(413, 'That image is larger than 10 MB.')
    const mime = sniffImage(r.body)
    if (!mime) throw new HttpError(422, 'That URL did not return a JPG, PNG, WEBP or GIF image.')
    out = { body: r.body, mime }
  } else {
    throw new HttpError(400, 'mode must be "image" or "screenshot"')
  }
  res.statusCode = 200
  res.setHeader('Content-Type', out.mime)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(out.body)
})
