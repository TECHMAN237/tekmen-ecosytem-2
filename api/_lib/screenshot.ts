// Optional website screenshots through any HTTP screenshot service that returns an image.
// Configure SCREENSHOT_URL_TEMPLATE with {url} where the encoded target URL goes, e.g.
//   https://api.screenshotone.com/take?access_key=YOUR_KEY&url={url}&viewport_width=1440&viewport_height=900&format=jpg
// The template (and its key) stays on the server. Without it, no screenshot is claimed.
import { env, HttpError } from './http.js'
import { sniffImage } from './net.js'

export const screenshotConfigured = () => !!env('SCREENSHOT_URL_TEMPLATE')?.includes('{url}')

export async function takeScreenshot(target: string): Promise<{ body: Buffer; mime: string }> {
  const tpl = env('SCREENSHOT_URL_TEMPLATE')
  if (!tpl || !tpl.includes('{url}')) throw new HttpError(503, 'No screenshot service is configured (SCREENSHOT_URL_TEMPLATE). Use the Open Graph image or upload one.', 'not_configured')
  let r: Response
  try { r = await fetch(tpl.replace('{url}', encodeURIComponent(target)), { signal: AbortSignal.timeout(45_000) }) }
  catch { throw new HttpError(504, 'The screenshot service did not respond in time.') }
  if (!r.ok) { console.error('[screenshot] service status', r.status); throw new HttpError(502, `The screenshot service failed (HTTP ${r.status}).`) }
  const body = Buffer.from(await r.arrayBuffer())
  const mime = sniffImage(body)
  if (!mime) throw new HttpError(502, 'The screenshot service did not return an image.')
  return { body, mime }
}
