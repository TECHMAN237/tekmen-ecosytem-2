// Reusable motion primitives. All of them respect prefers-reduced-motion and only use
// transform/opacity, so they run on the GPU. Pointer effects only run on mouse/trackpad devices.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useInView } from './ui'

const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches
export const prefersReduced = () => mq('(prefers-reduced-motion: reduce)')
const finePointer = () => mq('(hover: hover) and (pointer: fine)')

export function useReducedMotion() {
  const [r, setR] = useState(prefersReduced)
  useEffect(() => { const m = window.matchMedia('(prefers-reduced-motion: reduce)'); const f = () => setR(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return r
}

/** Headline whose words flip up in 3D one after another. Screen readers get the plain text. */
export function SplitWords({ text, className = '', delay = 0, step = 70 }: { text: string; className?: string; delay?: number; step?: number }) {
  const words = text.split(' ')
  return <span className={`split3d ${className}`}>
    <span className="sr-only">{text}</span>
    <span aria-hidden>{words.map((w, i) => <span key={i}><span className="w" style={{ animationDelay: `${delay + i * step}ms` }}>{w}</span>{i < words.length - 1 ? ' ' : ''}</span>)}</span>
  </span>
}

/** Rises out of depth (perspective + rotateX) when scrolled into view. */
export function Depth({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  // Fires as soon as any part is on screen: the starting tilt moves tall elements down, so a
  // percentage threshold could keep a visible block hidden.
  const [ref, on] = useInView<HTMLDivElement>(0, '0px 0px -4% 0px')
  return <div ref={ref} className={`rise-3d ${on ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

/** Card that tilts toward the pointer in 3D with eased smoothing and a moving glare.
 *  Children can use .z1/.z2/.z3 to float at different depths. */
export function Tilt3D({ children, className = '', max = 10, style }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const glare = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el || prefersReduced() || !finePointer()) return
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0, hovering = false
    const loop = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12 // eased follow, so it never snaps
      el.style.transform = `perspective(1000px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) ${hovering ? 'translateY(-6px)' : ''}`
      if (glare.current) glare.current.style.background = `radial-gradient(circle at ${50 + x * 60}% ${50 + y * 60}%, rgba(255,255,255,.55), transparent 55%)`
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001 || hovering) raf = requestAnimationFrame(loop); else raf = 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; kick() }
    const enter = () => { hovering = true; if (glare.current) glare.current.style.opacity = '1'; kick() }
    const leave = () => { hovering = false; tx = 0; ty = 0; if (glare.current) glare.current.style.opacity = '0'; kick() }
    el.addEventListener('pointermove', move); el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave) }
  }, [max])
  return <div ref={ref} className={`tilt3d relative ${className}`} style={style}>{children}<span ref={glare} className="glare" aria-hidden /></div>
}

/** Wrapper that pulls its child a few pixels toward the pointer (main calls to action). */
export function Magnetic({ children, strength = 0.25, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el || prefersReduced() || !finePointer()) return
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0
    const loop = () => { x += (tx - x) * 0.18; y += (ty - y) * 0.18; el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(loop) : 0 }
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - (r.left + r.width / 2)) * strength; ty = (e.clientY - (r.top + r.height / 2)) * strength; if (!raf) raf = requestAnimationFrame(loop) }
    const leave = () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [strength])
  return <span ref={ref} className={`inline-block ${className}`}>{children}</span>
}

/** Moves an element at a fraction of the scroll speed (background parallax). */
export function useParallax<T extends HTMLElement>(speed = 0.25) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current; if (!el || prefersReduced()) return
    let raf = 0
    const f = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const y = Math.min(window.scrollY, 1200) * speed; el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)` }) }
    f(); window.addEventListener('scroll', f, { passive: true }); return () => { window.removeEventListener('scroll', f); cancelAnimationFrame(raf) }
  }, [speed])
  return ref
}

/** Sticky cards that stack: each card shrinks and tilts back as the next one slides over it. */
export function StackCards({ items, top = 112, gap = 22 }: { items: ReactNode[]; top?: number; gap?: number }) {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    if (prefersReduced()) return
    let raf = 0
    const f = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        refs.current.forEach((el, i) => {
          const next = refs.current[i + 1]; if (!el) return
          if (!next) { el.style.transform = ''; return }
          const a = el.getBoundingClientRect(), b = next.getBoundingClientRect()
          const p = Math.max(0, Math.min(1, (a.bottom - b.top) / a.height)) // 0 = not covered, 1 = fully covered
          el.style.transform = `perspective(1200px) scale(${(1 - p * 0.06).toFixed(3)}) rotateX(${(p * 6).toFixed(2)}deg)`
          el.style.filter = `brightness(${(1 - p * 0.25).toFixed(3)})`
        })
      })
    }
    f(); window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f)
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); cancelAnimationFrame(raf) }
  }, [items.length])
  return <div className="space-y-6">
    {items.map((it, i) => <div key={i} ref={el => { refs.current[i] = el }} className="stack-card" style={{ top: top + i * gap }}>{it}</div>)}
  </div>
}
