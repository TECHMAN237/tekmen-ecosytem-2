// GET /api/status → which optional server features are configured (booleans only, no secrets).
import { handler, sendJson } from './_lib/http.js'
import { requireAdmin } from './_lib/auth.js'
import { textProviderStatus, imageProviderStatus } from './_lib/llm.js'
import { screenshotConfigured } from './_lib/screenshot.js'

export default handler(['GET'], async (req, res) => {
  await requireAdmin(req)
  sendJson(res, 200, { ai: textProviderStatus(), image: imageProviderStatus(), screenshot: { configured: screenshotConfigured() } })
})
