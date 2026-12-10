import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

// The two sister sites are static SPAs served from /sites/<name>/. This makes deep links
// (e.g. /sites/agency/services) fall back to that site's own index.html in dev & preview.
// On Vercel the same job is done by vercel.json.
function sisterSites(): Plugin {
  const mw = (root: string) => (req: any, _res: any, next: () => void) => {
    const url = (req.url || '').split('?')[0]
    const m = url.match(/^\/sites\/(agency|innovation)(?:\/(.*))?$/) // also /sites/agency without a trailing slash
    if (m) {
      let sub = m[2] || ''
      try { sub = decodeURIComponent(sub) } catch { /* keep the raw path */ } // file names with spaces
      const file = join(root, 'sites', m[1], sub)
      if (!(existsSync(file) && statSync(file).isFile())) req.url = `/sites/${m[1]}/index.html`
    }
    next()
  }
  return {
    name: 'sister-sites-fallback',
    configureServer: s => { s.middlewares.use(mw(join(s.config.root, 'public'))) },
    configurePreviewServer: s => { s.middlewares.use(mw(join(s.config.root, 'dist'))) },
  }
}

// Runs the serverless functions in /api (the same files Vercel deploys) inside `npm run dev`,
// so the admin dashboard works locally without the Vercel CLI.
const API_ROUTES = new Set(['ai', 'ai-image', 'site-preview', 'media-proxy', 'status', 'chat'])
function devApi(): Plugin {
  let server: ViteDevServer
  return {
    name: 'dev-api-functions',
    configureServer(s) {
      server = s
      // The dashboard now always uses the real Supabase project (public defaults in src/lib/portfolio.ts),
      // so the local demo bypass is only enabled on explicit request. Never active under tests or on Vercel.
      if (process.env.TEKMEN_ADMIN_DEMO === '1' && !process.env.VITEST) process.env.TEKMEN_DEV_DEMO = '1'
      s.middlewares.use(async (req, res, next) => {
        const m = (req.url || '').split('?')[0].match(/^\/api\/([a-z-]+)\/?$/)
        if (!m || !API_ROUTES.has(m[1])) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.ts`)
          await mod.default(req, res)
        } catch (e) {
          console.error(e)
          if (!res.headersSent) { res.statusCode = 500; res.end(JSON.stringify({ error: 'Dev API error' })) }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Make server-only variables from .env / .env.local visible to the /api functions in dev.
  // (Only VITE_* variables are ever exposed to browser code.)
  const all = loadEnv(mode, process.cwd(), '')
  for (const [k, v] of Object.entries(all)) if (process.env[k] === undefined) process.env[k] = v
  return {
    plugins: [react(), tailwindcss(), sisterSites(), devApi()],
    build: { chunkSizeWarningLimit: 700 },
    // From main: dev server reachable on the network (e.g. previews behind a proxy). Dev only.
    server: { host: '0.0.0.0', port: 3000, allowedHosts: true },
  }
})
