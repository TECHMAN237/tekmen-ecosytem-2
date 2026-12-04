// Real-network check of the website preview endpoint. Skipped unless LIVE_NETWORK=1.
//   PowerShell:  $env:LIVE_NETWORK='1'; npx vitest run tests/network.live.test.ts
import { describe, it, expect, vi, afterAll } from 'vitest'
import { Readable } from 'node:stream'

const live = process.env.LIVE_NETWORK === '1'
const realFetch = globalThis.fetch

describe.skipIf(!live)('site preview against real websites', () => {
  process.env.SUPABASE_URL = 'https://auth.invalid'; process.env.SUPABASE_ANON_KEY = 'anon'
  // Only the admin check is faked; the website request is real.
  vi.spyOn(globalThis, 'fetch').mockImplementation(((input: any, init?: any) =>
    String(input).startsWith('https://auth.invalid') ? Promise.resolve(new Response('true')) : realFetch(input, init)) as typeof fetch)
  afterAll(() => vi.restoreAllMocks())

  const call = async (path: string, body: unknown) => {
    const { default: handler } = await import(`../api/${path}.ts`)
    const req = Readable.from([Buffer.from(JSON.stringify(body))]) as any
    req.method = 'POST'; req.headers = { authorization: 'Bearer test' }
    const res: any = { statusCode: 200, headers: {}, setHeader(k: string, v: string) { this.headers[k.toLowerCase()] = v }, end(b: any) { this.body = b } }
    await handler(req, res)
    return res
  }

  it('extracts metadata from a public site', async () => {
    const res = await call('site-preview', { url: 'github.com' })
    const j = JSON.parse(res.body)
    console.log(JSON.stringify({ status: res.statusCode, title: j.metadata?.title, image: j.metadata?.image, favicon: j.metadata?.favicon, warnings: j.warnings }, null, 2))
    expect(res.statusCode).toBe(200)
    expect(j.metadata.title).toBeTruthy()
    expect(j.screenshotAvailable).toBe(false)
  }, 20_000)

  it('downloads an Open Graph image through the proxy', async () => {
    const meta = JSON.parse((await call('site-preview', { url: 'https://github.com' })).body).metadata
    const res = await call('media-proxy', { mode: 'image', url: meta.image })
    console.log('proxy', res.statusCode, res.headers['content-type'], res.body?.length)
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toMatch(/^image\//)
  }, 20_000)

  it('handles unreachable domains gracefully', async () => {
    const res = await call('site-preview', { url: 'https://this-domain-does-not-exist-tekmen-test.com' })
    console.log('unreachable', res.statusCode, res.body)
    expect([422, 502]).toContain(res.statusCode)
  }, 20_000)

  it('reports no screenshot service instead of faking one', async () => {
    const res = await call('media-proxy', { mode: 'screenshot', url: 'https://github.com' })
    expect(res.statusCode).toBe(503)
  })
})
