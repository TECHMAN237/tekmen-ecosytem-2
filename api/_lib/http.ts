// Minimal, framework-neutral helpers. Handlers use Node's (req, res) signature, which is what
// Vercel's Node runtime passes, and what the dev middleware in vite.config.ts passes too.
import type { IncomingMessage, ServerResponse } from 'node:http'

export type Req = IncomingMessage & { body?: unknown }
export type Res = ServerResponse

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message) }
}

export function env(name: string): string | undefined {
  const v = process.env[name]
  return v && v.trim() ? v.trim() : undefined
}

export function sendJson(res: Res, status: number, data: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

/** Reads a JSON body (Vercel may already have parsed it into req.body). */
export async function readJson<T = Record<string, unknown>>(req: Req, maxBytes = 200_000): Promise<T> {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body as T
  let raw = ''
  if (typeof req.body === 'string') raw = req.body
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString('utf8')
  else {
    const chunks: Buffer[] = []; let size = 0
    for await (const chunk of req) {
      const b = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer)
      size += b.length
      if (size > maxBytes) throw new HttpError(413, 'Request body too large')
      chunks.push(b)
    }
    raw = Buffer.concat(chunks).toString('utf8')
  }
  if (raw.length > maxBytes) throw new HttpError(413, 'Request body too large')
  try { return (raw ? JSON.parse(raw) : {}) as T } catch { throw new HttpError(400, 'Invalid JSON body') }
}

/** Wraps a handler with method checking and uniform error responses (no stack traces leaked). */
export function handler(methods: string[], fn: (req: Req, res: Res) => Promise<void>) {
  return async (req: Req, res: Res) => {
    try {
      if (!methods.includes(req.method || '')) {
        res.setHeader('Allow', methods.join(', '))
        throw new HttpError(405, 'Method not allowed')
      }
      await fn(req, res)
    } catch (e) {
      if (e instanceof HttpError) return sendJson(res, e.status, { error: e.message, code: e.code })
      console.error('[api] unexpected error', e)
      if (!res.headersSent) sendJson(res, 500, { error: 'Unexpected server error' })
    }
  }
}

export const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '')
