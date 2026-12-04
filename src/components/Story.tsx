import { useEffect, useRef } from 'react'
import { Container, Reveal, SectionHead, Cta, stagger } from './ui'

// Narrative timeline: one node, then the connections, then a living network (no dates are claimed
// beyond the 2023 start). Add dated milestones here once they are verified.
export const steps = [
  { t: 'One node', d: 'Zali Steeve, the first Techman, asked one question: what if technology could solve the problems around us?' },
  { t: 'The connections', d: 'A designer joined. Then an engineer, a developer, a builder. Every new person was a new connection.' },
  { t: 'A living network', d: 'Different skills, one shared vision. The network became TEKMEN Revolution and its four pillars.' },
  { t: 'A revolution through technology', d: 'One Techman became many. And together, we came to create a revolution through technology.' },
]
export default function Story({ full = false }: { full?: boolean }) {
  const ol = useRef<HTMLOListElement>(null); const bar = useRef<HTMLSpanElement>(null)
  // The line fills as the reader scrolls through the steps (scroll-linked, so it can't lag behind).
  useEffect(() => {
    let raf = 0
    const f = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ol.current, b = bar.current; if (!el || !b) return
        const r = el.getBoundingClientRect()
        b.style.transform = `scaleY(${Math.max(0, Math.min(1, (window.innerHeight * 0.7 - r.top) / r.height))})`
      })
    }
    f(); window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f)
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); cancelAnimationFrame(raf) }
  }, [])
  return (
    <section className="bg-white py-24 sm:py-28">
      <Container className="grid gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHead eyebrow="Our story" title="One Techman became many." gradFrom={2} dark={false} />
          <Reveal className="-mt-4 space-y-4 text-base leading-relaxed text-slate-600 sm:text-[1.0625rem]">
            <p className="text-xl font-semibold tracking-[-0.01em] text-navy">It started with one. Then came the connections.</p>
            <p>The first Techman was Zali Steeve, founder and CEO of TEKMEN Revolution: a young Cameroonian, passionate about technology, who wanted to build something that matters. Others with the same ambition joined the journey: designers, engineers, developers, builders.</p>
            <p className="font-semibold text-navy">Different talents. One shared vision.</p>
            <p>TEKMEN Revolution is not the work of one person. It is a network of people who believe technology is not just about writing code: it is about solving real problems, creating opportunities and building a better future.</p>
            <p className="text-lg font-bold tracking-[-0.01em] text-navy">One Techman became many. And together, we came to create a revolution through technology.</p>
            {!full && <div className="pt-4"><Cta to="/about">Discover Our Story</Cta></div>}
          </Reveal>
        </div>
        <ol ref={ol} className="relative space-y-9 self-center border-l-2 border-royal/12 pl-10">
          <span ref={bar} className="absolute -left-[2px] top-0 h-full w-[2px] origin-top grad-btn" style={{ transform: 'scaleY(0)' }} aria-hidden />
          {steps.map((s, i) => (
            <li key={s.t} className="relative">
              <Reveal delay={stagger(i)}>
                <span className="absolute -left-[3.15rem] top-0.5 grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-bold text-royal ring-2 ring-royal/25">{i + 1}</span>
                <h3 className="text-lg font-bold text-navy">{s.t}</h3><p className="mt-1.5 text-[0.95rem] leading-relaxed text-slate-600">{s.d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
