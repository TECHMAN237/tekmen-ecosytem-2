// Live portfolio section for the compiled sister sites (their source is not in this repo, so their
// hardcoded portfolios can't be edited). On /sites/agency/portfolio and /sites/innovation/work this
// inserts a Shadow-DOM section just above the site's footer listing projects published from /admin.
// Projects already hardcoded in those builds (is_legacy_static) are skipped to avoid duplicates.
import { useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { ArrowRight, Play } from 'lucide-react'
import { backendConfigured, coverOf, fetchCategories, fetchPublishedProjects, projectHref, type DivisionSlug, type PublicCategory, type PublicProject } from './lib/portfolio'

const ROUTES: { re: RegExp; division: DivisionSlug; title: string }[] = [
  { re: /^\/sites\/agency\/portfolio\/?$/, division: 'agency', title: 'Latest from TEKMEN Revolution Agency' },
  { re: /^\/sites\/innovation\/work\/?$/, division: 'innovation', title: 'Latest from TEKMEN Innovation Solutions' },
]

function LiveSection({ division, title }: { division: DivisionSlug; title: string }) {
  const [items, setItems] = useState<PublicProject[] | null>(null)
  const [total, setTotal] = useState(0)
  const [cats, setCats] = useState<PublicCategory[]>([])
  const [cat, setCat] = useState('')
  useEffect(() => { fetchCategories(division).then(setCats).catch(() => {}) }, [division])
  useEffect(() => {
    const ac = new AbortController()
    fetchPublishedProjects({ division, category: cat || undefined, excludeLegacy: true, limit: 9, signal: ac.signal })
      .then(r => { setItems(r.items); setTotal(r.total) }).catch(() => { if (!ac.signal.aborted) setItems([]) })
    return () => ac.abort()
  }, [division, cat])
  if (items === null || (items.length === 0 && !cat)) return null // nothing new published yet: render nothing
  const used = cats
  return <section className="bg-[#0c1124] px-5 py-16 text-white sm:px-8" aria-labelledby="tekmen-live-title">
    <div className="mx-auto max-w-6xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#5CD6F2]">Portfolio · updated live</p>
      <h2 id="tekmen-live-title" className="mt-2 text-3xl font-extrabold">{title}</h2>
      {used.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{[{ slug: '', name: 'All' }, ...used].map(c =>
        <button key={c.slug} onClick={() => setCat(c.slug)} aria-pressed={cat === c.slug} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c.slug ? 'grad-btn text-white' : 'bg-white/10 text-white/75 hover:bg-white/15'}`}>{c.name}</button>)}</div>}
      {items.length === 0 ? <p className="mt-8 text-white/60">No projects in this category yet.</p> :
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(p => {
          const src = coverOf(p)
          return <a key={p.id} href={projectHref(p)} className="group flex flex-col overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/10 transition hover:-translate-y-1 hover:bg-white/[0.07]">
            <div className="relative aspect-video overflow-hidden bg-[#101A39]">
              {p.cover?.kind === 'video' ? <><video src={p.cover.url} muted playsInline preload="metadata" className="h-full w-full object-cover" /><span className="absolute inset-0 grid place-items-center"><span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-[#101A39]"><Play size={18} /></span></span></>
                : src ? <img src={src} alt={p.cover?.alt_text || ''} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : null}
            </div>
            <div className="flex flex-1 flex-col p-5">
              {p.category && <span className="w-fit rounded-full bg-[#315FEA]/25 px-3 py-1 text-xs font-semibold text-[#c9d6ff]">{p.category.name}</span>}
              <h3 className="mt-3 text-lg font-bold">{p.title}</h3>
              {p.short_description && <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">{p.short_description}</p>}
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#8aa4ff]">View project <ArrowRight size={14} /></span>
            </div>
          </a>
        })}</div>}
      {total > items.length && <a href={`/portfolio/${division}${cat ? `?category=${cat}` : ''}`} className="mt-8 inline-flex items-center gap-2 rounded-full grad-btn px-6 py-3 text-sm font-semibold">See all {total} projects <ArrowRight size={16} /></a>}
    </div>
  </section>
}

export function startLiveSections(css: string) {
  if (!backendConfigured) return
  let current: { host: HTMLElement; root: Root; key: string } | null = null
  const unmount = () => { if (current) { current.root.unmount(); current.host.remove(); current = null } }
  const check = () => {
    const route = ROUTES.find(r => r.re.test(location.pathname))
    if (!route) return unmount()
    if (current && current.key === location.pathname && document.contains(current.host)) return
    unmount()
    const footers = document.querySelectorAll('#root footer')
    const anchor = footers[footers.length - 1]
    if (!anchor?.parentElement) return // site not rendered yet; the observer will call us again
    const host = document.createElement('div'); host.id = 'tekmen-live-portfolio'
    anchor.parentElement.insertBefore(host, anchor)
    const shadow = host.attachShadow({ mode: 'open' })
    const style = document.createElement('style'); style.textContent = css + '\n:host{all:initial;display:block} .lp{font-family:"Manrope",ui-sans-serif,system-ui,sans-serif}'
    const el = document.createElement('div'); el.className = 'lp'
    shadow.append(style, el)
    const root = createRoot(el); root.render(<LiveSection division={route.division} title={route.title} />)
    current = { host, root, key: location.pathname }
  }
  let queued = false
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; check() }) } }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
  window.addEventListener('popstate', schedule)
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = history[m]
    history[m] = function (this: History, data: unknown, unused: string, url?: string | URL | null) { orig.call(this, data, unused, url); schedule() }
  }
  schedule()
}
