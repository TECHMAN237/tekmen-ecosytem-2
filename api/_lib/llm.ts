// Text-generation provider abstraction. Claude (Anthropic) is implemented; to add another
// provider, implement TextProvider and register it in getTextProvider(). Keys stay server-side.
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { z } from 'zod'
import { env, HttpError } from './http.js'

export type Effort = 'low' | 'medium' | 'high'
export interface TextProvider {
  name: string
  model: string
  structured<S extends z.ZodType>(schema: S, system: string, user: string, effort: Effort): Promise<z.infer<S>>
}

class AnthropicProvider implements TextProvider {
  name = 'anthropic'
  model: string
  private client: Anthropic
  constructor(apiKey: string) {
    this.model = env('AI_MODEL') ?? 'claude-opus-5-5'
    this.client = new Anthropic({ apiKey, timeout: 55_000, maxRetries: 1 })
  }
  async structured<S extends z.ZodType>(schema: S, system: string, user: string, effort: Effort): Promise<z.infer<S>> {
    const forced = env('AI_EFFORT') as Effort | undefined
    try {
      const msg = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: 16000,
        // If a safety classifier declines, the API retries on a suitable fallback model in the same call.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: forced ?? effort, format: betaZodOutputFormat(schema) },
        system,
        messages: [{ role: 'user', content: user }],
      })
      if (msg.stop_reason === 'refusal') throw new HttpError(422, 'The AI declined this request. Try rephrasing the project information.')
      if (msg.stop_reason === 'max_tokens') throw new HttpError(502, 'The AI response was cut off. Try a shorter input.')
      if (!msg.parsed_output) throw new HttpError(502, 'The AI returned a response that could not be read. Please try again.')
      return msg.parsed_output as z.infer<S>
    } catch (e) {
      if (e instanceof HttpError) throw e
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
        throw new HttpError(503, 'The AI provider rejected the server API key. Check ANTHROPIC_API_KEY.', 'provider_auth')
      if (e instanceof Anthropic.RateLimitError) throw new HttpError(429, 'The AI provider is rate-limiting requests. Wait a moment and retry.')
      if (e instanceof Anthropic.BadRequestError) { console.error('[ai] bad request', e.message); throw new HttpError(502, 'The AI provider rejected the request.') }
      if (e instanceof Anthropic.APIConnectionTimeoutError) throw new HttpError(504, 'The AI took too long to answer. Please retry.')
      if (e instanceof Anthropic.APIError) { console.error('[ai] api error', e.status, e.message); throw new HttpError(502, 'The AI provider returned an error. Please retry.') }
      throw e
    }
  }
}

export function textProviderStatus() {
  const provider = (env('AI_PROVIDER') ?? 'anthropic').toLowerCase()
  const configured = provider === 'anthropic' && !!env('ANTHROPIC_API_KEY')
  return { provider, configured, model: configured ? (env('AI_MODEL') ?? 'claude-opus-5-5') : null }
}

export function getTextProvider(): TextProvider {
  const provider = (env('AI_PROVIDER') ?? 'anthropic').toLowerCase()
  if (provider !== 'anthropic') throw new HttpError(503, `AI_PROVIDER "${provider}" is not implemented. Supported: anthropic.`, 'not_configured')
  const key = env('ANTHROPIC_API_KEY')
  if (!key) throw new HttpError(503, 'AI is not configured. Set ANTHROPIC_API_KEY on the server.', 'not_configured')
  return new AnthropicProvider(key)
}

// ------------------------------------------------------------- image generation ----
export function imageProviderStatus() {
  const provider = (env('IMAGE_PROVIDER') ?? '').toLowerCase()
  return { provider: provider || null, configured: provider === 'openai' && !!env('OPENAI_API_KEY') }
}

/** Returns a PNG as base64. Only OpenAI's Images API is wired in; anything else reports "not configured". */
export async function generateImage(prompt: string): Promise<{ b64: string; mime: string; model: string }> {
  const { configured } = imageProviderStatus()
  if (!configured) throw new HttpError(503, 'AI image generation is not configured (IMAGE_PROVIDER=openai + OPENAI_API_KEY). Upload an image instead.', 'not_configured')
  const model = env('IMAGE_MODEL') ?? 'gpt-image-1'
  let r: Response
  try {
    r = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('OPENAI_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, size: '1536x1024', n: 1 }),
      signal: AbortSignal.timeout(110_000),
    })
  } catch { throw new HttpError(504, 'The image provider did not respond in time.') }
  const data = await r.json().catch(() => null) as { data?: { b64_json?: string }[]; error?: { message?: string } } | null
  if (!r.ok || !data?.data?.[0]?.b64_json) {
    console.error('[ai-image] provider error', r.status, data?.error?.message)
    throw new HttpError(502, r.status === 401 ? 'The image provider rejected the API key.' : 'The image provider could not generate an image.')
  }
  return { b64: data.data[0].b64_json, mime: 'image/png', model }
}
