import { useEffect, useRef, type ReactNode } from 'react'

// GSAP + ScrollTrigger + Lenis live in their own chunk, fetched after the first paint.
const load = () => import('../lib/scrollMotion')
const whenIdle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 1500 }); else window.setTimeout(fn, 300)
}

/** Mount once on the public site: smooth wheel scrolling (not on /admin, not with reduced motion). */
export function SmoothScroll() {
  useEffect(() => {
    let alive = true, stop: (() => void) | undefined
    whenIdle(() => load().then(m => { if (!alive) return; m.startLenis(); stop = m.stopLenis }))
    return () => { alive = false; stop?.() }
  }, [])
  return null
}

/** A section that rises over the previous one as a rounded, slightly tilted sheet.
 *  `recede` is a CSS selector for content behind it that should fall back while it covers it. */
export function Sheet({ children, className = '', tilt, scale, recede }: { children: ReactNode; className?: string; tilt?: number; scale?: number; recede?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let alive = true, cleanup: (() => void) | undefined
    load().then(m => {
      if (!alive || !ref.current) return
      const behind = recede ? Array.from(document.querySelectorAll<HTMLElement>(recede)) : []
      cleanup = m.sheetReveal(ref.current, { tilt, scale, behind })
    })
    return () => { alive = false; cleanup?.() }
  }, [tilt, scale, recede])
  return <div ref={ref} className={`sheet ${className}`}>{children}</div>
}
