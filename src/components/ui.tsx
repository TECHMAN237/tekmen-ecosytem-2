import { useEffect, useRef, useState, type ReactNode } from 'react'
import type React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Code2, BrainCircuit, BarChart3, Cloud, ShieldCheck, Network, Smartphone, Palette, Cpu, Trophy, Users } from 'lucide-react'

export const icons: Record<string, typeof Code2> = { Code2, BrainCircuit, BarChart3, Cloud, ShieldCheck, Network, Smartphone, Palette, Cpu, Trophy, Users }

/** Becomes true once the element has entered the viewport (fires once, never re-animates). */
export function useInView<T extends HTMLElement>(threshold = 0.15, rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null); const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold, rootMargin })
    io.observe(el); return () => io.disconnect()
  }, [threshold, rootMargin])
  return [ref, on] as const
}

/** The single scroll-reveal used across the site: short rise + fade, strong ease-out. */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, on] = useInView<HTMLDivElement>(0.12)
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`reveal ${on ? 'in' : ''} ${className}`}>{children}</div>
}
/** Non-uniform stagger for groups (feels less mechanical than a fixed step). */
export const stagger = (i: number) => [0, 70, 130, 180, 220, 255, 285, 310][i] ?? 310 + (i - 7) * 20

/** Large photographs: clip-path wipe from the bottom with a slow settle of the image inside.
 *  The observer watches the unclipped outer box: a fully clipped element never counts as visible. */
export function RevealImage({ src, alt, className = '', imgClassName = '' }: { src: string; alt: string; className?: string; imgClassName?: string }) {
  const [ref, on] = useInView<HTMLDivElement>(0.2)
  return <div ref={ref} className={className}><div className={`reveal-img h-full w-full overflow-hidden ${on ? 'in' : ''}`}><img src={src} alt={alt} loading="lazy" decoding="async" className={`h-full w-full object-cover ${imgClassName}`} /></div></div>
}

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const f = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const h = document.documentElement.scrollHeight - window.innerHeight; if (bar.current) bar.current.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})` }) }
    f(); window.addEventListener('scroll', f, { passive: true }); return () => { window.removeEventListener('scroll', f); cancelAnimationFrame(raf) }
  }, [])
  return <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent" aria-hidden><div ref={bar} className="h-full origin-left grad-btn" style={{ transform: 'scaleX(0)' }} /></div>
}

export function Marquee({ children, reverse = false, className = '' }: { children: ReactNode; reverse?: boolean; className?: string }) {
  return <div className={`marquee-wrap overflow-hidden ${className}`} aria-hidden><div className={`marquee ${reverse ? 'rev' : ''}`}><div className="flex shrink-0 gap-4 pr-4">{children}</div><div className="flex shrink-0 gap-4 pr-4">{children}</div></div></div>
}

const isExternal = (to: string) => to.startsWith('/sites/') || to.startsWith('http') || to.startsWith('mailto:')
type Variant = 'primary' | 'ghost' | 'light' | 'dark'
const styles: Record<Variant, string> = {
  primary: 'grad-btn text-white shadow-lg shadow-royal/25 hover:shadow-xl hover:shadow-royal/35 hover:brightness-110 shine',
  ghost: 'border border-white/25 text-white hover:border-white/45 hover:bg-white/10',
  light: 'bg-white text-navy hover:bg-mist shine',
  dark: 'border border-navy/15 text-navy hover:border-navy hover:bg-navy hover:text-white',
}
export function Cta({ to, children, variant = 'primary', arrow = true, className = '' }: { to: string; children: ReactNode; variant?: Variant; arrow?: boolean; className?: string }) {
  const cls = `press group/cta inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold ${styles[variant]} ${className}`
  const inner = <>{children}{arrow && <ArrowRight size={16} className="transition-transform group-hover/cta:translate-x-1" />}</>
  return isExternal(to) ? <a href={to} className={cls}>{inner}</a> : <Link to={to} className={cls}>{inner}</Link>
}

/** Words that rise out of a blur one after another when scrolled into view (XENA statement effect).
 *  Screen readers get the plain text. */
export function WordsIn({ text, className = '', gradFrom, dark = true }: { text: string; className?: string; gradFrom?: number; dark?: boolean }) {
  const [ref, on] = useInView<HTMLSpanElement>(0.3)
  const words = text.split(' ')
  return <span ref={ref} className={`words-in ${on ? 'is-visible' : ''} ${className}`}>
    <span className="sr-only">{text}</span>
    <span aria-hidden>{words.map((w, i) => <span key={i}><span className={`w ${gradFrom !== undefined && i >= gradFrom ? (dark ? 'grad-anim' : 'grad-anim grad-deep') : ''}`} style={{ '--i': i } as React.CSSProperties}>{w}</span>{i < words.length - 1 ? ' ' : ''}</span>)}</span>
  </span>
}

/** Pointer spotlight: writes --mx/--my (px) on the element; pair with the .spot class. Fine pointers only. */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const move = (e: PointerEvent) => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`) }) }
    el.addEventListener('pointermove', move); return () => { el.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])
  return ref
}

/** Section heading. The label is sentence case (no tracked all-caps); the title carries the weight. */
export function SectionHead({ eyebrow, title, text, dark = false, center = false, gradFrom }: { eyebrow?: string; title: string; text?: string; dark?: boolean; center?: boolean; gradFrom?: number }) {
  return (
    <Reveal className={`mb-12 max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      {eyebrow && <p className={`mb-3 text-sm font-semibold ${dark ? 'text-cyan-hi' : 'text-royal'}`}>{eyebrow}</p>}
      <h2 className={`h-section ${dark ? 'text-white' : 'text-navy'}`}><WordsIn text={title} gradFrom={gradFrom} dark={dark} /></h2>
      {text && <p className={`mt-5 text-base leading-relaxed sm:text-[1.0625rem] ${dark ? 'text-white/70' : 'text-slate-600'}`}>{text}</p>}
    </Reveal>
  )
}
export const Container = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>
