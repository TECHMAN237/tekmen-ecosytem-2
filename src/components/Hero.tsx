import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Users, CalendarCheck, MapPin, Palette, Cpu, Trophy, Star, Network, ArrowRight, type LucideIcon } from 'lucide-react'
import { Container, useSpotlight } from './ui'
import { SplitWords, Magnetic } from './motion'
import { StoryVideoButton } from './StoryVideo'
import { heroSrcSet } from './PageHero'
import { CONSULT, LINKS, contact } from '../data/site'

const HeroScene = lazy(() => import('./HeroScene'))

/** If the 3D scene can't load (offline, stale cache, no WebGL), the hero simply shows without it. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.warn('[hero] 3D scene unavailable', e) }
  render() { return this.state.failed ? null : this.props.children }
}

function useDesktop() {
  const q = '(min-width: 1024px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => { const mm = window.matchMedia(q); const f = () => setM(mm.matches); mm.addEventListener('change', f); return () => mm.removeEventListener('change', f) }, [])
  return m
}

// The four pillars around TEKMEN Revolution (doc 03: Agency · Innovation Solutions · Team · Community).
type Pillar = { name: string; focus: string; to: string; external: boolean; icon: LucideIcon; color: string; x: number; y: number; main?: boolean }
const pillars: Pillar[] = [
  { name: 'Innovation Solutions', focus: 'Technology Solutions', to: LINKS.innovation, external: true, icon: Cpu, color: '#5CD6F2', x: 80, y: 18, main: true },
  { name: 'Agency', focus: 'Digital Presence', to: LINKS.agency, external: true, icon: Palette, color: '#315FEA', x: 18, y: 22 },
  { name: 'Team', focus: 'Competitive Innovation', to: '/team', external: false, icon: Trophy, color: '#7654E8', x: 82, y: 80 },
  { name: 'Community', focus: 'People & Collaboration', to: '/community', external: false, icon: Users, color: '#8aa4ff', x: 20, y: 80 },
]

function PillarNode({ p, compact = false }: { p: Pillar; compact?: boolean }) {
  const body = <>
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-night" style={{ background: p.color, boxShadow: `0 10px 26px -10px ${p.color}` }}><p.icon size={17} /></span>
    <span className="min-w-0 text-left">
      <span className="block text-[13px] font-extrabold leading-tight text-white">{compact ? p.name : `TEKMEN ${p.name}`}</span>
      <span className="block text-[11px] font-medium text-white/55">{p.focus}</span>
    </span>
    {p.main && !compact && <span className="absolute -top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-cyan-hi px-2 py-0.5 text-[10px] font-bold text-night"><Star size={10} className="fill-night" />Main branch</span>}
  </>
  const cls = `eco-node relative flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-3 shadow-2xl shadow-black/30 backdrop-blur-md ${p.main && !compact ? 'ring-1 ring-cyan-hi/40' : ''}`
  return p.external ? <a href={p.to} className={cls}>{body}</a> : <Link to={p.to} className={cls}>{body}</Link>
}

/** TEKMEN Revolution at the centre, the four pillars around it, connected by flowing lines. */
function EcosystemMap({ desktop }: { desktop: boolean }) {
  return (
    <div className="relative aspect-square w-full">
      <div className="xs-rings sm absolute left-1/2 top-1/2" aria-hidden><i /><i /><i /></div>
      <div className="absolute inset-[24%] rounded-full bg-violet/30 blur-3xl" aria-hidden />
      {desktop && <div className="absolute inset-[14%]" aria-hidden><SceneBoundary><Suspense fallback={null}><HeroScene className="absolute inset-0" /></Suspense></SceneBoundary></div>}
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>{pillars.map(p => <linearGradient key={p.name} id={`l-${p.name.replace(/\W/g, '')}`} x1="50" y1="50" x2={p.x} y2={p.y} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#ffffff" stopOpacity=".15" /><stop offset="1" stopColor={p.color} stopOpacity=".9" /></linearGradient>)}</defs>
        {pillars.map(p => <line key={p.name} x1="50" y1="50" x2={p.x} y2={p.y} stroke={`url(#l-${p.name.replace(/\W/g, '')})`} strokeWidth={p.main ? 0.55 : 0.4} strokeLinecap="round" className="eco-line" />)}      </svg>
      {/* centre: the parent organisation */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="rise flex items-center gap-2.5 rounded-full border border-white/20 bg-night/70 py-2 pl-2 pr-4 shadow-2xl shadow-royal/30 backdrop-blur-md" style={{ animationDelay: '900ms' }}>
          <img src="/img/logo.png" alt="" className="h-8 w-8 rounded-full" />
          <span className="text-sm font-extrabold tracking-wide">TEKMEN <span className="font-medium text-white/70">Revolution</span></span>
        </div>
      </div>
      {pillars.map((p, i) => (
        <div key={p.name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <div className="bob" style={{ animationDelay: `${-i * 1.5}s` }}>
            <div className="rise" style={{ animationDelay: `${1050 + i * 120}ms` }}><PillarNode p={p} /></div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Hero() {
  const desktop = useDesktop() // one WebGL scene only, placed for the screen size
  const spot = useSpotlight<HTMLElement>()
  return (
    <section ref={spot} className="spot relative isolate overflow-hidden bg-night text-white">
      {/* living background: low-opacity photo, aurora, masked grid */}
      <img src="/img/site/hero-ecosystem.webp" srcSet={heroSrcSet('/img/site/hero-ecosystem.webp')} sizes="100vw" alt="" fetchPriority="high" decoding="async" className="kenburns absolute inset-0 -z-30 h-full w-full object-cover opacity-30" aria-hidden />
      <div className="absolute inset-0 -z-20 bg-gradient-to-r from-night via-night/85 to-night/40" aria-hidden />
      <div className="absolute inset-0 -z-20 bg-gradient-to-t from-night via-transparent to-night/70" aria-hidden />
      <div className="xs-grid -z-10" aria-hidden />
      <div className="aurora-a absolute -left-40 -top-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-royal/25 blur-3xl" aria-hidden />
      <div className="aurora-b absolute -right-40 bottom-[-10rem] -z-10 h-[36rem] w-[36rem] rounded-full bg-violet/25 blur-3xl" aria-hidden />
      <span className="xs-node right-[8%] top-[18%] hidden lg:block" aria-hidden />

      {!desktop && <div className="pointer-events-none absolute inset-0 -z-10 opacity-35" aria-hidden>
        <SceneBoundary><Suspense fallback={null}><HeroScene className="absolute -right-24 top-24 h-[26rem] w-[26rem]" /></Suspense></SceneBoundary>
      </div>}

      <div data-hero-recede className="origin-top">
      <Container className="relative grid min-h-[min(920px,100svh)] items-center gap-12 pb-20 pt-32 lg:grid-cols-[1fr_1fr] lg:pt-28">
        <div>
          <p className="rise mb-7 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.05] py-1.5 pl-2 pr-4 text-sm font-semibold text-white/85 backdrop-blur">
            <span className="relative grid h-5 w-5 place-items-center"><span className="absolute h-2 w-2 animate-ping rounded-full bg-cyan-hi/70" /><span className="h-2 w-2 rounded-full bg-cyan-hi" /></span>
            TEKMEN Revolution · A technology ecosystem
          </p>
          <h1 className="display text-[clamp(2.8rem,6vw,5.4rem)] leading-[0.98]">
            <SplitWords text="One vision." />{' '}<br className="hidden sm:block" />
            <SplitWords text="Four pillars." className="grad-words" delay={260} />
          </h1>
          <p className="rise lede mt-7 max-w-xl text-white/75" style={{ animationDelay: '650ms' }}>
            TEKMEN Revolution brings together digital services, technology innovation, competitive teams and a growing community to build solutions, empower people and create real-world impact.
          </p>
          {/* main actions: the ecosystem and a consultation first, then the solutions and the story */}
          <div className="rise mt-10" style={{ animationDelay: '780ms' }}>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Magnetic className="w-full sm:w-auto">
                <Link to="/ecosystem" className="cta-ring press shine inline-flex w-full items-center justify-center gap-2 rounded-full grad-btn px-6 py-4 text-base font-bold text-white shadow-xl shadow-royal/40 sm:w-auto"><Network size={18} />Explore the Ecosystem</Link>
              </Magnetic>
              <Link to={CONSULT} className="press inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-4 text-base font-semibold text-white hover:border-white/40 hover:bg-white/[0.07]"><CalendarCheck size={18} />Book a Free Consultation</Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a href={LINKS.innovation} title="TEKMEN Innovation Solutions: apps, AI, IoT and custom software" className="press group inline-flex items-center gap-3 rounded-full py-2 pl-2 pr-4 text-sm font-semibold text-white/85 hover:text-white">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 backdrop-blur transition group-hover:scale-105"><Cpu size={16} /></span>
                Discover Our Solutions<ArrowRight size={15} className="-ml-1 transition-transform group-hover:translate-x-1" />
              </a>
              <StoryVideoButton label="Watch Our Story" tone="dark" />
            </div>
          </div>
          <p className="rise mt-9 flex items-center gap-2 text-sm text-white/50" style={{ animationDelay: '900ms' }}><MapPin size={15} />{contact.location} · building since 2023</p>

          {/* phones and tablets: the four pillars as a compact grid */}
          <div className="rise mt-10 grid grid-cols-2 gap-3 lg:hidden" style={{ animationDelay: '1000ms' }}>
            {pillars.map(p => <PillarNode key={p.name} p={p} compact />)}
          </div>
        </div>

        <div className="relative hidden lg:block" aria-label="The TEKMEN Revolution ecosystem">
          <EcosystemMap desktop={desktop} />
        </div>
      </Container>
      </div>

      <div className="rise absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-semibold text-white/45 md:flex" style={{ animationDelay: '1.4s' }} aria-hidden>
        <span className="relative h-9 w-5 rounded-full border border-white/25"><span className="bob absolute left-[7px] top-2 h-1.5 w-1 rounded-full bg-white/70" style={{ animationDuration: '1.8s' }} /></span>
        Scroll
      </div>
    </section>
  )
}
