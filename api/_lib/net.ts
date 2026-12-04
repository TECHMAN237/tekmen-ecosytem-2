// Safe outbound fetching of user-supplied URLs (website previews, Open Graph images).
// Guards: http/https only, no credentials in URL, standard ports, every hop's hostname resolved
// and rejected if it points to a private/loopback/link-local/reserved address, manual redirects
// (max 4), hard timeout, and a byte cap on the response body.
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { HttpError } from './http.js'

const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443'])
export const USER_AGENT = 'Mozilla/5.0 (compatible; TEKMEN-PreviewBot/1.0; +portfolio preview)'

export function normalizeUrl(input: string): URL {
  let s = (input || '').trim()
  if (!s) throw new HttpError(400, 'Please enter a URL')
  if (s.length > 2048) throw new HttpError(400, 'URL is too long')
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s
  let u: URL
  try { u = new URL(s) } catch { throw new HttpError(400, 'That does not look like a valid URL') }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new HttpError(400, 'Only http and https URLs are supported')
  if (u.username || u.password) throw new HttpError(400, 'URLs with embedded credentials are not allowed')
  if (!ALLOWED_PORTS.has(u.port)) throw new HttpError(400, 'Only standard web ports are allowed')
  const host = u.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || !host.includes('.') && !isIP(host.replace(/^\[|\]$/g, '')))
    throw new HttpError(400, 'That address is not publicly reachable')
  u.hash = ''
  return u
}

function ipv4ToInt(ip: string) { return ip.split('.').reduce((a, o) => (a << 8) + Number(o), 0) >>> 0 }
const V4_BLOCKS: [string, number][] = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip)
  if (v === 4) {
    const n = ipv4ToInt(ip)
    return V4_BLOCKS.some(([base, bits]) => ((n ^ ipv4ToInt(base)) >>> (32 - bits)) === 0)
  }
  if (v === 6) {
    const s = ip.toLowerCase()
    if (s === '::' || s === '::1') return true
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
    if (mapped) return isPrivateAddress(mapped[1])
    if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(s)) return true // hex-form mapped v4: reject conservatively
    const first = parseInt(s.split(':')[0] || '0', 16)
    if ((first & 0xfe00) === 0xfc00) return true // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return true // multicast
    if (s.startsWith('64:ff9b:') || s.startsWith('2001:db8:') || s.startsWith('2002:')) return true // NAT64 / docs / 6to4
    return false
  }
  return true // not an IP at all → treat as unsafe
}

async function assertPublicHost(u: URL) {
  const host = u.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) { if (isPrivateAddress(host)) throw new HttpError(400, 'That address is not publicly reachable'); return }
  let addrs: { address: string }[]
  try { addrs = await lookup(host, { all: true, verbatim: true }) } catch { throw new HttpError(422, `Could not resolve ${host}. Check the domain name.`) }
  if (!addrs.length || addrs.some(a => isPrivateAddress(a.address))) throw new HttpError(400, 'That address is not publicly reachable')
}

export type SafeResponse = { url: string; status: number; contentType: string; body: Buffer; truncated: boolean }

export async function safeFetch(input: string | URL, opts: { maxBytes: number; timeoutMs?: number; accept?: string }): Promise<SafeResponse> {
  let u = typeof input === 'string' ? normalizeUrl(input) : input
  const deadline = AbortSignal.timeout(opts.timeoutMs ?? 9000)
  for (let hop = 0; hop <= 4; hop++) {
    await assertPublicHost(u)
    let r: Response
    try {
      r = await fetch(u, {
        redirect: 'manual', signal: deadline,
        headers: { 'User-Agent': USER_AGENT, Accept: opts.accept ?? '*/*', 'Accept-Language': 'en,fr;q=0.8' },
      })
    } catch (e) {
      if ((e as Error)?.name === 'TimeoutError' || (e as Error)?.name === 'AbortError') throw new HttpError(504, 'The website took too long to respond')
      throw new HttpError(502, 'Could not connect to the website')
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      const next = new URL(r.headers.get('location')!, u)
      u = normalizeUrl(next.toString())
      await r.body?.cancel().catch(() => {})
      continue
    }
    // Stream with a byte cap so a huge response can't exhaust memory.
    const chunks: Buffer[] = []; let size = 0; let truncated = false
    if (r.body) {
      const reader = r.body.getReader()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > opts.maxBytes) { truncated = true; chunks.push(Buffer.from(value.subarray(0, value.byteLength - (size - opts.maxBytes)))); await reader.cancel().catch(() => {}); break }
        chunks.push(Buffer.from(value))
      }
    }
    return { url: u.toString(), status: r.status, contentType: (r.headers.get('content-type') || '').toLowerCase(), body: Buffer.concat(chunks), truncated }
  }
  throw new HttpError(508, 'Too many redirects')
}

/** Sniffs real image type from magic bytes (never trust the remote Content-Type alone). */
export function sniffImage(b: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  if (b.length > 6 && b.toString('ascii', 0, 4) === 'GIF8') return 'image/gif'
  return null
}
