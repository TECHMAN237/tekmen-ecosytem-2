// POST /api/chat → TEKMEN AI answer, streamed as plain text.
// Body: { messages: [{ role: 'user' | 'assistant', content: string }, ...] } (last one from the user).
// Limits: 12 messages of context, 1,000 characters per visitor message, per-IP rate limit.
import { handler, readJson, HttpError, type Req } from './_lib/http.js'
import { gemini, geminiModel, systemInstructionFor } from './_lib/gemini.js'

const MAX_TURNS = 12
const MAX_USER_CHARS = 1000
const MAX_TOTAL_CHARS = 9000

// Best-effort rate limit (per server instance): 8 requests / minute and 80 / day per IP.
const hits = new Map<string, { minute: number; m: number; day: number; d: number }>()
function rateLimit(ip: string) {
  const now = Date.now(), minute = Math.floor(now / 60_000), day = Math.floor(now / 86_400_000)
  const h = hits.get(ip) ?? { minute, m: 0, day, d: 0 }
  if (h.minute !== minute) { h.minute = minute; h.m = 0 }
  if (h.day !== day) { h.day = day; h.d = 0 }
  h.m++; h.d++; hits.set(ip, h)
  if (hits.size > 5000) for (const [k, v] of hits) if (v.day !== day) hits.delete(k)
  if (h.m > 8) throw new HttpError(429, 'Too many questions in a short time. Please wait a minute and try again.', 'rate_limited')
  if (h.d > 80) throw new HttpError(429, 'Daily question limit reached. You can still contact the team at techmenrevolution@gmail.com.', 'rate_limited')
}
const clientIp = (req: Req) => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || String(req.headers['x-real-ip'] ?? '') || req.socket?.remoteAddress || 'unknown'

type Msg = { role: 'user' | 'assistant'; content: string }
function parse(body: unknown): Msg[] {
  const raw = (body as { messages?: unknown })?.messages
  if (!Array.isArray(raw) || !raw.length) throw new HttpError(400, 'Ask a question to start.', 'empty')
  const msgs = raw.slice(-MAX_TURNS).map(m => ({
    role: (m as Msg)?.role === 'assistant' ? 'assistant' as const : 'user' as const,
    content: typeof (m as Msg)?.content === 'string' ? (m as Msg).content.trim() : '',
  })).filter(m => m.content)
  while (msgs.length && msgs[0].role !== 'user') msgs.shift() // the conversation must start with the visitor
  const last = msgs[msgs.length - 1]
  if (!last || last.role !== 'user') throw new HttpError(400, 'Ask a question to start.', 'empty')
  if (last.content.length > MAX_USER_CHARS) throw new HttpError(413, `Please keep your question under ${MAX_USER_CHARS} characters.`, 'too_long')
  let total = 0
  return msgs.reverse().filter(m => (total += m.content.length) <= MAX_TOTAL_CHARS).reverse().map(m => ({ ...m, content: m.content.slice(0, 2000) }))
}

export default handler(['POST'], async (req, res) => {
  const ai = gemini()
  if (!ai) throw new HttpError(503, 'TEKMEN AI is not configured yet (the server is missing GEMINI_API_KEY). You can reach the team at techmenrevolution@gmail.com.', 'not_configured')
  rateLimit(clientIp(req))
  const messages = parse(await readJson(req, 40_000))

  let stream
  try {
    stream = await ai.models.generateContentStream({
      model: geminiModel(),
      contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      config: { systemInstruction: systemInstructionFor(messages[messages.length - 1].content), temperature: 0.4, maxOutputTokens: 800 },
    })
  } catch (e) {
    console.error('[chat] Gemini request failed', e instanceof Error ? e.message : e)
    throw new HttpError(502, 'TEKMEN AI is unavailable right now. Please try again in a moment, or contact the team at techmenrevolution@gmail.com.', 'upstream')
  }

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Accel-Buffering', 'no')
  let wrote = false
  try {
    for await (const chunk of stream) {
      const text = chunk.text
      if (text) { res.write(text); wrote = true }
    }
    if (!wrote) res.write("Sorry, I couldn't produce an answer. Please rephrase, or contact the team at techmenrevolution@gmail.com.")
  } catch (e) {
    console.error('[chat] stream interrupted', e instanceof Error ? e.message : e)
    res.write(wrote ? '\n\n(The answer was interrupted. Please try again.)' : 'TEKMEN AI is unavailable right now. Please try again in a moment.')
  }
  res.end()
})

