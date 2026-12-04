// POST /api/ai  { action, brief?, project?, website?, categories?, field?, project_id? }
// Admin-only. Returns { result, provider, model }. Never writes to the portfolio itself:
// the editor shows the suggestion and the administrator decides what to keep.
import { handler, readJson, sendJson, HttpError } from './_lib/http.js'
import { requireAdmin, insertAsUser } from './_lib/auth.js'
import { getTextProvider } from './_lib/llm.js'
import { ACTIONS, AiInput, SYSTEM } from './_lib/actions.js'

export default handler(['POST'], async (req, res) => {
  const admin = await requireAdmin(req)
  const parsed = AiInput.safeParse(await readJson(req, 120_000))
  if (!parsed.success) throw new HttpError(400, 'Invalid AI request: ' + parsed.error.issues.slice(0, 3).map(i => `${i.path.join('.')} ${i.message}`).join('; '))
  const input = parsed.data
  const spec = ACTIONS[input.action]
  const prompt = spec.prompt(input) // may throw a friendly 400
  const provider = getTextProvider()
  const result = await provider.structured(spec.schema, SYSTEM, prompt, spec.effort)
  await insertAsUser(admin, 'ai_generation_history', {
    action: input.action, project_id: input.project_id ?? null, provider: provider.name, model: provider.model,
    input: { brief: input.brief ?? null, field: input.field ?? null, project: input.project ?? null, website_url: input.website?.url ?? null },
    output: result,
  })
  sendJson(res, 200, { result, provider: provider.name, model: provider.model })
})
