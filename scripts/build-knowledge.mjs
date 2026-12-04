// Builds the TEKMEN AI knowledge base from what the website actually shows, so the chatbot stays in
// sync with the site. Runs before every build (`npm run knowledge`, called by `npm run build` / `dev`).
//
// Sources
//   1. src/data/*.ts         — services, pillars, projects (with status), team, community, contact, site map
//   2. public/sites/agency    — the Agency site served by this deployment: prices, subscriptions, FAQ
//   3. docs/tekmen/*.md       — official TEKMEN documentation (prices there are historical)
// Outputs
//   src/ai/knowledge.md                 — human-readable knowledge file (review it in a PR)
//   api/_lib/knowledge.generated.ts     — the same text, embedded for the serverless function
import { build } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync, mkdirSync, mkdtempSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const rel = (...p) => join(root, ...p)

// ---------------------------------------------------------------- 1. site data (TypeScript)
const tmp = mkdtempSync(join(tmpdir(), 'tekmen-knowledge-'))
const entry = join(tmp, 'entry.ts')
writeFileSync(entry, ['site', 'projects', 'team', 'community', 'sitemap'].map(m => `export * from ${JSON.stringify(rel('src', 'data', m + '.ts').replace(/\\/g, '/'))}`).join('\n'))
const outFile = join(tmp, 'data.mjs')
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error' })
const data = await import(pathToFileURL(outFile).href)

// ---------------------------------------------------------------- 2. Agency site (compiled bundle)
function agencyServices() {
  const dir = rel('public', 'sites', 'agency', 'assets')
  if (!existsSync(dir)) return []
  const file = readdirSync(dir).find(f => /^index-.*\.js$/.test(f)); if (!file) return []
  const js = readFileSync(join(dir, file), 'utf8')
  const str = '"((?:[^"\\\\]|\\\\.)*)"' // a JS string literal (minified bundles use double quotes)
  const bi = `\\w+\\?${str}:${str}` // lang ? "EN" : "FR"
  const unq = s => s.replace(/\\"/g, '"').replace(/\\n/g, ' ')
  const out = []
  const ids = [...js.matchAll(/\{id:"(developpement-web|graphic-design|montage-video|marketing-digital)"/g)]
  ids.forEach((m, k) => {
    const seg = js.slice(m.index, ids[k + 1]?.index ?? m.index + 60000)
    const title = seg.match(new RegExp(`[{,]title:(?:${bi}|${str})`)) // not "subtitle:"; bilingual or plain
    const pricing = [...seg.matchAll(new RegExp(`label:(?:${bi}|${str}),price:${bi},description:${bi}`, 'g'))].map(p => ({
      label: unq(p[1] ?? p[3]), labelFr: unq(p[2] ?? p[3]), price: unq(p[4]), priceFr: unq(p[5]), description: unq(p[6]), descriptionFr: unq(p[7]),
    }))
    const subs = [...seg.matchAll(new RegExp(`name:${str},features:\\w+\\?\\[([^\\]]*)\\]:\\[([^\\]]*)\\],price:${bi}`, 'g'))].map(s => ({
      name: unq(s[1]), features: [...s[2].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(f => unq(f[1])), price: unq(s[4]), priceFr: unq(s[5]),
    }))
    const faq = [...seg.matchAll(new RegExp(`question:${bi},answer:${bi}`, 'g'))].map(q => ({ q: unq(q[1]), qFr: unq(q[2]), a: unq(q[3]), aFr: unq(q[4]) }))
    out.push({ id: m[1], title: title ? unq(title[1] ?? title[3]) : m[1], titleFr: title ? unq(title[2] ?? title[3]) : m[1], path: `/sites/agency/${m[1]}`, pricing, subs, faq })
  })
  // A service id also appears in menus/links: keep, per service, the occurrence that carries its prices.
  const score = s => s.pricing.length * 10 + s.subs.length * 5 + s.faq.length
  const best = new Map()
  for (const s of out) if (!best.has(s.id) || score(s) > score(best.get(s.id))) best.set(s.id, s)
  return [...best.values()].filter(s => score(s) > 0)
}

// ---------------------------------------------------------------- 3. official documentation
const docsDir = rel('docs', 'tekmen')
const docs = existsSync(docsDir) ? readdirSync(docsDir).filter(f => /^\d\d-.*\.md$/.test(f)).sort().map(f => ({ f, text: readFileSync(join(docsDir, f), 'utf8').trim() })) : []

// ---------------------------------------------------------------- compose
const L = []
const h = s => L.push('', s, '')
L.push('# TEKMEN AI knowledge base', '', `Generated ${new Date().toISOString().slice(0, 10)} by scripts/build-knowledge.mjs from the website's own data. Do not edit by hand.`)

h('## 1. Site map: link only to these paths (internal paths start with "/"; "/sites/..." are the Agency and Innovation Solutions sites)')
for (const s of data.sitemap) L.push(`- [${s.title}](${s.path}): ${s.about}`)

h('## 2. Contact')
const c = data.contact
L.push(`- Email: ${c.email}`, `- WhatsApp: ${c.whatsappDisplay} (https://wa.me/${c.whatsapp})`, `- Location: ${c.location}`, '- Free consultation form: /contact#consultation', `- LinkedIn (founder): ${data.social.linkedin}`, `- GitHub: ${data.social.github}`)

const ag = agencyServices()
h('## 3. Prices shown on the website (TEKMEN Agency): the only prices you may quote. A final quote is always confirmed by the team.')
if (!ag.length) L.push('- (No prices found on the Agency site copy.)')
for (const s of ag) {
  L.push('', `### ${s.title}${s.titleFr !== s.title ? ` / ${s.titleFr}` : ''} (page: ${s.path})`)
  for (const p of s.pricing) L.push(`- ${p.label}${p.labelFr !== p.label ? ` / ${p.labelFr}` : ''}: ${p.price} (FR: ${p.priceFr}). ${p.description}`)
  if (s.subs.length) { L.push('- Monthly subscriptions:'); for (const x of s.subs) L.push(`  - ${x.name}: ${x.price} (FR: ${x.priceFr}). Includes: ${x.features.join(', ')}`) }
  if (s.faq.length) { L.push('- FAQ:'); for (const q of s.faq) L.push(`  - Q: ${q.q} A: ${q.a}`, `  - Q (FR): ${q.qFr} R: ${q.aFr}`) }
}

h('## 4. TEKMEN Innovation Solutions services (main site, /#solutions). No public prices: quotes after a free consultation (/contact#consultation).')
for (const s of data.services) L.push(`- ${s.title}: ${s.text}${s.example ? ` Example built: ${s.example}.` : ''}`)

h('## 5. The four pillars of TEKMEN Revolution')
for (const b of data.branches) L.push(`- ${b.title}: ${b.text} Link: ${b.to}`)

h('## 6. Projects (portfolio). Always give the real status; detail page: /portfolio/project/<id>')
for (const p of data.projects) {
  L.push(`- ${p.name} (id: ${p.id}; category: ${p.category}; status: ${p.status}; detail: /portfolio/project/${p.id}${p.website ? `; website: ${p.website}` : ''}${p.demo ? `; live demo: ${p.demo}` : ''}${p.repo ? `; source: ${p.repo}` : ''})`)
  L.push(`  ${p.text}`)
  if (p.features?.length) L.push(`  Features: ${p.features.join('; ')}`)
  if (p.tech?.length) L.push(`  Tech: ${p.tech.join(', ')}`)
}

h('## 7. Team members shown on the site (/team, /team/members)')
for (const m of data.members) L.push(`- ${m.name}: ${m.role} (${m.expertise}). ${m.bio}`)
L.push('', 'Team experiences:')
for (const e of data.experiences.filter(e => !e.placeholder)) L.push(`- ${e.title} [${e.category}; ${e.status}]: ${e.text}`)

h('## 8. TEKMEN Community (/community, join: /community#join)')
L.push(`- Domains: ${data.domains.map(d => d.title).join(', ')}`)
for (const b of data.benefits) L.push(`- ${b.title} (${b.status === 'available' ? 'available now' : 'planned, not available yet'}): ${b.text}`)

h('## 9. Official TEKMEN documentation (prices in this documentation are HISTORICAL, never quote them as current)')
for (const d of docs) L.push('', `<!-- ${d.f} -->`, d.text.replace(/^#/gm, '###'))

const md = L.join('\n').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n') + '\n' // CRLF docs (Windows checkout) give the same output as on Vercel

// The narrative concept is "connection / network". Guard against the old one coming back.
const banned = md.match(/\b(spark|sparks|étincelle|étincelles)\b/i)
if (banned) { console.error(`[knowledge] The word "${banned[0]}" appeared in the knowledge base. TEKMEN's story uses the connection / network concept; remove it from the site data or docs.`); process.exit(1) }

mkdirSync(rel('src', 'ai'), { recursive: true })
writeFileSync(rel('src', 'ai', 'knowledge.md'), md)
writeFileSync(rel('api', '_lib', 'knowledge.generated.ts'), `// GENERATED by scripts/build-knowledge.mjs — do not edit. Source of truth: src/data, public/sites/agency, docs/tekmen.\nexport const KNOWLEDGE = ${JSON.stringify(md)}\nexport const KNOWLEDGE_CHARS = ${md.length}\n`)
console.log(`[knowledge] ${md.length.toLocaleString()} chars · ${data.sitemap.length} links · ${ag.length} Agency services (${ag.reduce((n, s) => n + s.pricing.length + s.subs.length, 0)} prices, ${ag.reduce((n, s) => n + s.faq.length, 0)} FAQ) · ${data.projects.length} projects · ${docs.length} docs`)
