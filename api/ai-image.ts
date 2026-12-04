// POST /api/ai-image { title, short_description, division, category, direction? }
// Generates an abstract cover in the TEKMEN visual identity. Returns { b64, mime } for the editor
// to preview; nothing is saved until the administrator accepts it. Admin-only.
import { handler, readJson, sendJson, str } from './_lib/http.js'
import { requireAdmin, insertAsUser } from './_lib/auth.js'
import { generateImage } from './_lib/llm.js'
import { buildImagePrompt } from './_lib/actions.js'

export default handler(['POST'], async (req, res) => {
  const admin = await requireAdmin(req)
  const b = await readJson<Record<string, unknown>>(req, 20_000)
  const prompt = buildImagePrompt({
    title: str(b.title, 200), short_description: str(b.short_description, 600),
    division: str(b.division, 40), category: str(b.category, 80), direction: str(b.direction, 400),
  })
  const img = await generateImage(prompt)
  await insertAsUser(admin, 'ai_generation_history', { action: 'generate_image', provider: 'openai', model: img.model, input: { prompt }, output: { generated: true } })
  sendJson(res, 200, { b64: img.b64, mime: img.mime, prompt })
})
