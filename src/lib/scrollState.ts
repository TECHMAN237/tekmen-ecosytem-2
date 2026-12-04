// Tiny, dependency-free handle on the page scroller. Components (modals, the chat panel, route
// changes) use it without importing Lenis/GSAP; src/lib/scrollMotion.ts plugs Lenis in when it loads.
type Api = { stop(): void; start(): void; toTop(): void; toElement(el: HTMLElement): void }

let api: Api | null = null
let locks = 0

export function registerScroller(next: Api | null) { api = next; if (api && locks > 0) api.stop() }

export const scroller = {
  /** Freeze page scrolling (nested: every lock() needs an unlock()). */
  lock() { locks++; if (locks === 1) { api?.stop(); document.documentElement.classList.add('scroll-locked') } },
  unlock() { locks = Math.max(0, locks - 1); if (locks === 0) { api?.start(); document.documentElement.classList.remove('scroll-locked') } },
  toTop() { if (api) api.toTop(); else window.scrollTo(0, 0) },
  toElement(el: HTMLElement) { if (api) api.toElement(el); else el.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
}
