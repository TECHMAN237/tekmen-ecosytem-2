import type { ReactNode } from 'react'
import { Container, useSpotlight } from './ui'
import { SplitWords, useParallax } from './motion'

/**
 * Header ("blue layer") used by every page after the home page.
 * Same height on every page at a given screen size; content is anchored to the bottom so titles
 * of different lengths never push the layer up or down. A real photo (or a live `visual`, e.g. the
 * network animation on the About page) sits behind the layer with a slow zoom and a scroll parallax.
 */
export const PAGE_HERO_HEIGHT = 'h-[560px] sm:h-[520px] lg:h-[560px]'

/** /img/site/hero-*.webp ships with a 1280px sibling (scripts/to-webp.mjs): phones download that one. */
export function heroSrcSet(src: string) {
  return /^\/img\/site\/hero-[a-z0-9-]+\.webp$/.test(src) && !src.endsWith('-1280.webp') ? `${src.replace(/\.webp$/, '-1280.webp')} 1280w, ${src} 2000w` : undefined
}

export function PageHero({ eyebrow, title, text, image, visual, children, imagePosition = 'center' }: {
  eyebrow: string; title: string; text?: string; image?: string; visual?: ReactNode; children?: ReactNode; imagePosition?: string
}) {
  const bg = useParallax<HTMLDivElement>(0.28)
  const spot = useSpotlight<HTMLElement>()
  return (
    <section ref={spot} className={`spot relative isolate flex overflow-hidden bg-night text-white ${PAGE_HERO_HEIGHT}`}>
      <div ref={bg} className="absolute inset-0 -z-20" aria-hidden>
        {visual ?? (image && <img src={image} srcSet={heroSrcSet(image)} sizes="100vw" alt="" decoding="async" fetchPriority="high" className="kenburns h-full w-full object-cover opacity-50" style={{ objectPosition: imagePosition }} />)}
      </div>
      {/* the blue layer: readable on any photo */}
      <div className={`absolute inset-0 -z-10 bg-gradient-to-r from-night ${visual ? 'via-night/70 to-transparent' : 'via-night/85 to-night/45'}`} aria-hidden />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/30 to-night/60" aria-hidden />
      <div className="xs-grid -z-10" aria-hidden />
      {!visual && <div className="xs-rings sm right-[18%] top-1/2 -z-10 hidden md:block" aria-hidden><i /><i /><i /></div>}
      <div className="aurora-a absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-violet/30 blur-3xl" aria-hidden />
      <div className="aurora-b absolute -bottom-40 left-1/4 -z-10 h-96 w-96 rounded-full bg-royal/20 blur-3xl" aria-hidden />

      <Container className="flex flex-col justify-end pb-14 pt-24 sm:pb-16">
        <p className="rise mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-semibold text-cyan-hi backdrop-blur">{eyebrow}</p>
        <h1 className="max-w-3xl text-[2.25rem] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-5xl lg:text-6xl"><SplitWords text={title} delay={80} step={60} /></h1>
        {text && <p className="rise lede mt-5 line-clamp-3 max-w-2xl text-white/75" style={{ animationDelay: '380ms' }}>{text}</p>}
        {children && <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '480ms' }}>{children}</div>}
      </Container>
    </section>
  )
}
