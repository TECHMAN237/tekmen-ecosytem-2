// Scroll choreography (loaded lazily, after first paint): Lenis smooth scrolling + GSAP ScrollTrigger.
// Inspired by the hero → next-section transition studied on nuxcine.com (see docs/motion/nuxcine-scroll-study.md):
// the hero holds still while the next section rises over it as a rounded, slightly tilted "sheet"
// that straightens and widens as it covers the screen. Our own implementation, values and assets.
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { registerScroller } from './scrollState'

gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
let lenis: Lenis | null = null
let tick: ((time: number) => void) | null = null

/** Smooth wheel scrolling (touch keeps native momentum). Nested scrollable panels keep scrolling
 *  natively thanks to allowNestedScroll + data-lenis-prevent on chat/menus/modals. */
export function startLenis() {
  if (lenis || reduced()) return
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1, allowNestedScroll: true, anchors: { offset: -72 }, stopInertiaOnNavigate: true })
  lenis.on('scroll', ScrollTrigger.update)
  tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  registerScroller({
    stop: () => lenis?.stop(),
    start: () => lenis?.start(),
    toTop: () => lenis?.scrollTo(0, { immediate: true, force: true }),
    toElement: el => lenis?.scrollTo(el, { offset: -72 }),
  })
}

export function stopLenis() {
  if (tick) gsap.ticker.remove(tick)
  lenis?.destroy(); lenis = null; tick = null
  registerScroller(null)
}

export const refresh = () => ScrollTrigger.refresh()

type SheetOpts = {
  /** Starting tilt in degrees (negative = counter-clockwise). */
  tilt?: number
  /** Starting scale. */
  scale?: number
  /** Elements behind the sheet that recede while it covers them (hero content, ecosystem map…). */
  behind?: (HTMLElement | null)[]
}

/** The rising "sheet": scrubbed from tilted / narrower / very rounded to straight / full width.
 *  Desktop gets the full effect; phones a lighter scale-in; reduced motion gets nothing.
 *  Returns a cleanup that reverts every inline style it set. */
export function sheetReveal(sheet: HTMLElement, { tilt = -4, scale = 0.9, behind = [] }: SheetOpts = {}) {
  if (reduced()) return () => {}
  const mm = gsap.matchMedia() // owns every tween below; mm.revert() restores the original styles
  {
    mm.add('(min-width: 1024px)', () => {
      gsap.fromTo(sheet, { rotate: tilt, scale, '--sheet-radius': '72px', transformOrigin: '50% 0%' }, {
        rotate: 0, scale: 1, '--sheet-radius': '32px', ease: 'none',
        scrollTrigger: { trigger: sheet, start: 'top bottom', end: 'top top', scrub: 0.6 },
      })
      for (const el of behind.filter(Boolean) as HTMLElement[]) {
        gsap.fromTo(el, { scale: 1, opacity: 1, y: 0 }, {
          scale: 0.9, opacity: 0.25, y: -40, ease: 'none',
          scrollTrigger: { trigger: sheet, start: 'top bottom', end: 'top top', scrub: 0.6 },
        })
      }
    })
    mm.add('(max-width: 1023.98px)', () => {
      gsap.fromTo(sheet, { scale: 0.95, '--sheet-radius': '40px', transformOrigin: '50% 0%' }, {
        scale: 1, '--sheet-radius': '24px', ease: 'none',
        scrollTrigger: { trigger: sheet, start: 'top bottom', end: 'top 35%', scrub: 0.4 },
      })
    })
  }
  // Layout settles after fonts and images: recompute trigger positions once things have loaded.
  const t = window.setTimeout(() => ScrollTrigger.refresh(), 600)
  return () => { window.clearTimeout(t); mm.revert() }
}
