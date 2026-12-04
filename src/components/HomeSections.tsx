import { Link } from 'react-router-dom'
import type React from 'react'
import {
  Globe, Smartphone, BrainCircuit, Cpu, LayoutDashboard, Code2, ArrowRight, ArrowUpRight, CalendarCheck, MessageCircle,
  Lightbulb, ClipboardList, Rocket, Check, Star, Users, Trophy, Palette, Mic, HeartHandshake, Network, Waypoints, type LucideIcon,
} from 'lucide-react'
import { Container, SectionHead, Reveal, icons, stagger, useInView, useSpotlight } from './ui'
import { StoryVideoButton } from './StoryVideo'
import { Depth, StackCards, Magnetic } from './motion'
import { ProjectCard, FeaturedProjectCard, CardSkeleton } from './PortfolioParts'
import { usePublishedProjects } from '../lib/usePortfolio'
import { branches, services, consultHref, CONSULT, whatsappHref, type Service, type Branch } from '../data/site'

const serviceIcons: Record<Service['icon'], LucideIcon> = { Globe, Smartphone, BrainCircuit, Cpu, LayoutDashboard, Code2 }

/* ------------------------------------------------------------------ about (2nd) ---- */
const dimensions = [
  { icon: Cpu, t: 'Technology', d: 'Build solutions that are useful and innovative.' },
  { icon: Users, t: 'People', d: 'Bring talented people together and help them grow.' },
  { icon: HeartHandshake, t: 'Impact', d: 'Create real value for businesses, communities and society.' },
]
export function AboutIntro() {
  return (
    <section id="story" className="relative scroll-mt-16 overflow-hidden bg-white py-24 sm:py-32">
      <Container className="grid items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <Depth className="relative">
          <div className="relative overflow-hidden rounded-[2rem] bg-night shadow-2xl shadow-navy/30">
            {/* the founder, the first Techman: the story starts with one real person */}
            <img src="/img/site/founder-story.webp" srcSet="/img/site/founder-story-640.webp 640w, /img/site/founder-story.webp 1086w" sizes="(min-width: 1024px) 36rem, 92vw" width={1086} height={1448}
              alt="Zali Steeve, founder and CEO of TEKMEN Revolution, the first Techman" loading="lazy" decoding="async" className="aspect-[4/4.5] w-full object-cover object-[50%_18%]" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/95 via-night/40 via-30% to-transparent to-60%" />
            <div className="absolute inset-x-7 bottom-7">
              <p className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-3xl">“One Techman<br />became many.”</p>
              <p className="mt-2 text-sm font-semibold text-white/75">Zali Steeve · Founder &amp; CEO</p>
            </div>
          </div>
          <div className="bob absolute -right-4 -top-5 hidden rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:block">
            <p className="text-[11px] font-semibold text-slate-500">Started in</p><p className="text-xl font-extrabold leading-none text-navy">2023 · Cameroon</p>
          </div>
        </Depth>
        <div>
          <SectionHead eyebrow="About TEKMEN Revolution" title="It started with one. Then came the connections." gradFrom={4} dark={false} />
          <Reveal className="-mt-6 space-y-4 text-base leading-relaxed text-slate-600 sm:text-[1.0625rem]">
            <p>The first Techman was <strong className="text-navy">Zali Steeve</strong>, founder and CEO of TEKMEN Revolution, a young Cameroonian with one question: what if technology could solve the problems around us? Then came a designer. An engineer. A developer. A builder. Every new person was a new connection.</p>
            <p><strong className="text-navy">Different skills. One vision. One Techman became many.</strong> Together they became TEKMEN Revolution: not the work of one person, but an ecosystem built by many to turn ideas into real solutions.</p>
          </Reveal>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {dimensions.map((d, i) => (
              <Reveal key={d.t} delay={stagger(i)}>
                <div className="h-full rounded-2xl border border-slate-200 bg-mist/60 p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-xl grad-btn text-white"><d.icon size={17} /></span>
                  <p className="mt-3 font-extrabold text-navy">{d.t}</p><p className="mt-1 text-sm leading-snug text-slate-600">{d.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={200} className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <StoryVideoButton label="Discover our story" tone="solid" chapter="origin" />
            <Link to="/about" className="group inline-flex items-center gap-1.5 text-sm font-bold text-royal hover:text-violet">Read our story<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></Link>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------- the four pillars (3rd) ---- */
const pillarMeta: Record<string, { focus: string; brings: string; image: string }> = {
  innovation: { focus: 'Technology Solutions', brings: 'Turns promising ideas into real products', image: '/img/site/hero-portfolio-innovation.webp' },
  agency: { focus: 'Digital Presence', brings: 'Branding, design and market communication', image: '/img/site/card-agency.webp' },
  team: { focus: 'Competitive Innovation', brings: 'Hackathons, prototypes and visibility', image: '/img/site/card-team.webp' },
  community: { focus: 'People & Collaboration', brings: 'Grows the talent of the whole ecosystem', image: '/img/site/card-community.webp' },
}
function PillarCard({ b, main = false }: { b: Branch; main?: boolean }) {
  const m = pillarMeta[b.id]; const Icon = icons[b.icon]
  const spot = useSpotlight<HTMLAnchorElement>()
  const inner = <>
    <img src={m.image} alt="" loading="lazy" decoding="async" className={`card-media absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-700 group-hover:scale-105 ${main ? 'object-[72%_center] opacity-50' : ''}`} />
    <div className="absolute inset-0 bg-gradient-to-t from-night via-night/80 to-night/30" />
    <span className="absolute inset-x-0 top-0 h-1" style={{ background: b.accent }} aria-hidden />
    {main && <span className="absolute right-6 top-6 inline-flex items-center gap-1.5 rounded-full bg-cyan-hi px-3 py-1 text-xs font-bold text-night"><Star size={13} className="fill-night" />Main branch</span>}
    <div className="relative mt-auto">
      <span className="grid h-12 w-12 place-items-center rounded-2xl text-night" style={{ background: b.accent, boxShadow: `0 14px 30px -12px ${b.accent}` }}><Icon size={22} /></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em]" style={{ color: b.accent }}>{m.focus}</p>
      <h3 className={`mt-1.5 font-extrabold tracking-[-0.03em] ${main ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{b.title}</h3>
      <p className={`mt-3 text-white/75 ${main ? 'max-w-lg text-base' : 'text-sm'}`}>{b.text}</p>
      {main && <ul className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">{['Web apps', 'Mobile apps', 'AI', 'IoT', 'Digital platforms'].map(t => <li key={t} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur"><Check size={12} />{t}</li>)}</ul>}
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
        <span className="text-xs font-medium text-white/55">{m.brings}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-white">{b.cta}<ArrowUpRight size={16} className="card-arrow" /></span>
      </div>
    </div>
  </>
  const cls = `spot ring-hover card-lift group relative flex h-full flex-col overflow-hidden rounded-3xl bg-night p-7 text-white shadow-2xl shadow-navy/25 sm:p-8 ${main ? 'min-h-[30rem] lg:min-h-full' : 'min-h-[15rem]'}`
  return b.external ? <a ref={spot} href={b.to} className={cls}>{inner}</a> : <Link ref={spot} to={b.to} className={cls}>{inner}</Link>
}
export function EcosystemPillars() {
  const main = branches.find(b => b.id === 'innovation')!
  const order = ['agency', 'team', 'community'].map(id => branches.find(b => b.id === id)!)
  return (
    <section id="ecosystem" className="scroll-mt-16 bg-mist py-24 sm:py-32">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="The TEKMEN ecosystem" title="Four pillars. One connected ecosystem." gradFrom={2} dark={false}
            text="Independent in their responsibilities, connected in their operations. Each pillar brings something the others need — together they turn ideas into impact." />
          <Reveal className="mb-12 shrink-0"><Link to="/ecosystem" className="press group inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-6 py-3.5 text-sm font-bold text-navy shadow-sm hover:border-royal hover:text-royal">Explore the ecosystem<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link></Reveal>
        </div>
        <div className="grid gap-6 md:grid-cols-3 lg:grid-rows-3">
          <Depth className="h-full md:col-span-3 lg:col-span-2 lg:row-span-3"><PillarCard b={main} main /></Depth>
          {order.map((b, i) => <Depth key={b.id} delay={120 + i * 110} className="h-full"><PillarCard b={b} /></Depth>)}
        </div>
      </Container>
    </section>
  )
}

/* ---------------------------------------- the statement (XENA motion design, 4th) ---- */
const journey: [string, LucideIcon][] = [
  ['Community grows the talent', Users],
  ['Team builds the prototype', Trophy],
  ['Innovation Solutions ships the product', Cpu],
  ['Agency takes it to market', Palette],
]
/** "One Techman became many. Together, a revolution." — same structure and motion as XENA's
 *  "L'étudiant parle. Xena coordonne." section: aurora, masked grid, pulsing rings, pointer
 *  spotlight, words rising out of a blur, then idea pill → network core → chips popping in. */
export function EcosystemStatement() {
  const [ref, on] = useInView<HTMLElement>(0.3)
  const spot = useSpotlight<HTMLDivElement>()
  const line1 = ['One Techman', 'became many.'], line2 = ['Together,', 'a revolution.']
  return (
    <section ref={ref} className={`xs ${on ? 'is-visible' : ''}`}>
      <div ref={spot} className="spot relative grid min-h-[720px] place-items-center px-5 py-28 text-center sm:px-8">
        <img src="/img/site/hero-portfolio-community.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-[0.12]" aria-hidden />
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-80" aria-hidden>
          <div className="aurora-a absolute -left-[6%] -top-[12%] h-[520px] w-[520px] rounded-full bg-violet/60 blur-[90px]" />
          <div className="aurora-b absolute -right-[8%] top-[10%] h-[460px] w-[460px] rounded-full bg-royal/60 blur-[90px]" />
          <div className="aurora-a absolute -bottom-[18%] left-[35%] h-[420px] w-[420px] rounded-full bg-cyan-hi/40 blur-[90px]" style={{ animationDuration: '22s' }} />
        </div>
        <div className="xs-grid" aria-hidden />
        <div className="xs-rings left-1/2 top-1/2" aria-hidden><i /><i /><i /></div>
        <span className="xs-node right-[16%] top-[20%]" aria-hidden />
        <span className="xs-node xs-node-sm left-[12%] bottom-[24%]" aria-hidden style={{ animationDelay: '-1.4s' }} />

        <div className="relative z-[2] flex w-full max-w-5xl flex-col items-center gap-9">
          <p className="xs-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#bfe9ff]"><Network size={14} className="text-cyan-hi" />How the ecosystem works</p>
          <h2 className="xs-title m-0 text-[clamp(2.6rem,7vw,6.2rem)] font-extrabold leading-[1.02] tracking-[-0.05em]" style={{ perspective: 800 }}>
            <span className="sr-only">{[...line1, ...line2].join(' ')}</span>
            <span aria-hidden>
              {line1.map((w, i) => <span key={w} className="w" style={{ '--i': i } as React.CSSProperties}>{w}&nbsp;</span>)}<br />
              {line2.map((w, i) => <span key={w} className="w grad-anim" style={{ '--i': i + 2 } as React.CSSProperties}>{w}&nbsp;</span>)}
            </span>
          </h2>
          <p className="xs-flow -mt-3 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
            It started with one: <strong className="font-semibold text-white">Zali Steeve</strong>, the first Techman. Then came the connections: designers, engineers, developers, builders.
            One Techman became many. <span className="text-white">And together, we came to create a revolution through technology.</span>
          </p>
          <div className="xs-flow mt-2 grid w-full items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
            <div className="xs-glass flex flex-wrap items-center gap-3 justify-self-center rounded-[22px] px-[18px] py-[14px] shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] lg:justify-self-end">
              <span className="xs-mic grid h-10 w-10 flex-none place-items-center rounded-full grad-btn"><Mic size={18} /></span>
              <span className="xs-wave" aria-hidden>{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ '--k': k } as React.CSSProperties} />)}</span>
              <em className="w-full text-left text-[13px] not-italic text-[#c7d3f5]">“I have an idea that could help my community…”</em>
            </div>
            <div className="xs-core mx-auto grid h-16 w-16 place-items-center rounded-full grad-btn"><Waypoints size={22} /></div>
            <div className="grid gap-2.5 justify-self-center lg:justify-self-start">
              {journey.map(([t, I], c) => (
                <div key={t} className="xs-chip xs-glass flex items-center gap-2.5 rounded-2xl px-4 py-3 text-left text-sm font-medium text-[#eaf0ff]" style={{ '--c': c } as React.CSSProperties}>
                  <I size={15} className="text-cyan-hi" />{t}<Check size={14} className="ml-auto rounded-full bg-cyan-hi p-0.5 text-night" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------- Innovation Solutions services (5th) ---- */
/** Small product-like illustration on top of each service card (pure HTML/CSS, no images). */
function ServiceVisual({ id, accent }: { id: string; accent: string }) {
  const bar = (w: string, o = 1) => <span className="block h-1.5 rounded-full bg-navy/15" style={{ width: w, opacity: o }} />
  switch (id) {
    case 'web': return <div className="w-[86%] overflow-hidden rounded-xl border border-navy/10 bg-white shadow-lg shadow-navy/10">
      <div className="flex items-center gap-1 border-b border-navy/10 px-3 py-2"><i className="h-2 w-2 rounded-full bg-[#ff6b6b]" /><i className="h-2 w-2 rounded-full bg-[#ffc24b]" /><i className="h-2 w-2 rounded-full bg-[#4ade80]" /><span className="ml-2 h-3 flex-1 rounded bg-mist" /></div>
      <div className="grid grid-cols-[1fr_1.4fr] gap-3 p-3"><div className="space-y-1.5">{bar('90%')}{bar('70%', .7)}{bar('80%', .5)}<span className="mt-2 block h-4 w-14 rounded-md" style={{ background: accent }} /></div>
        <div className="flex items-end gap-1.5">{[40, 65, 50, 85, 70].map((h, i) => <span key={i} className="flex-1 rounded-t" style={{ height: `${h * 0.5}px`, background: i === 3 ? accent : `${accent}55` }} />)}</div></div>
    </div>
    case 'mobile': return <div className="flex items-end gap-3">
      <div className="h-32 w-[4.6rem] rounded-[1.1rem] border-[3px] border-navy bg-white p-1.5 shadow-lg shadow-navy/20"><div className="mx-auto mb-1.5 h-1 w-6 rounded-full bg-navy/20" /><div className="grid grid-cols-2 gap-1">{[0, 1, 2, 3, 4, 5].map(i => <span key={i} className="aspect-square rounded-md" style={{ background: i % 3 === 0 ? accent : `${accent}33` }} />)}</div></div>
      <div className="mb-3 rounded-xl bg-white px-3 py-2 text-[10px] font-bold text-navy shadow-md">🔔 New exam uploaded</div>
    </div>
    case 'ai': return <div className="relative h-28 w-44">
      <svg viewBox="0 0 176 112" className="absolute inset-0 h-full w-full" aria-hidden>{[[20, 24, 88, 56], [20, 88, 88, 56], [88, 56, 156, 20], [88, 56, 156, 56], [88, 56, 156, 92]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={accent} strokeOpacity=".45" strokeWidth="1.5" className="eco-line" />)}</svg>
      {[[20, 24], [20, 88], [156, 20], [156, 56], [156, 92]].map(([x, y], i) => <span key={i} className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white" style={{ left: x, top: y, borderColor: accent }} />)}
      <span className="absolute left-[88px] top-[56px] grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${accent}, #315FEA)` }}><BrainCircuit size={17} /></span>
    </div>
    case 'iot': return <div className="relative grid h-28 w-28 place-items-center">
      {[0, 1].map(i => <span key={i} className="svc-pulse absolute inset-0 rounded-full border-2" style={{ borderColor: accent, animationDelay: `${i * 1.2}s` }} />)}
      <span className="relative grid h-16 w-16 place-items-center rounded-2xl bg-navy text-white shadow-xl"><Cpu size={26} style={{ color: accent }} /><span className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full border-2 border-white bg-[#ff5a5a]" /></span>
    </div>
    case 'platforms': return <div className="grid w-[80%] grid-cols-3 gap-2">
      <span className="col-span-2 rounded-lg bg-white p-2 shadow-md"><span className="block text-[9px] font-bold text-slate-400">Users</span><span className="block text-base font-extrabold text-navy">+128</span></span>
      <span className="rounded-lg p-2 shadow-md" style={{ background: accent }} />
      <span className="rounded-lg bg-white p-2 shadow-md" />{[0, 1].map(i => <span key={i} className="rounded-lg bg-white p-2 shadow-md"><span className="block h-1.5 w-full rounded-full" style={{ background: `${accent}88` }} /><span className="mt-1 block h-1.5 w-2/3 rounded-full bg-navy/10" /></span>)}
    </div>
    default: return <div className="w-[80%] rounded-xl bg-navy p-3 font-mono text-[11px] leading-relaxed text-white/80 shadow-lg shadow-navy/30">
      <p><span style={{ color: accent }}>const</span> workflow = <span className="text-cyan-hi">build</span>(</p><p className="pl-3">yourTeam, <span className="text-[#b49cff]">'no spreadsheets'</span></p><p>)</p>
    </div>
  }
}
function ServiceCard({ s, layout }: { s: Service; layout: 'normal' | 'wide' | 'row' }) {
  const wide = layout !== 'normal'
  const Icon = serviceIcons[s.icon]
  const spot = useSpotlight<HTMLDivElement>()
  return (
    <div ref={spot} className={`spot spot-light ring-hover card svc-shadow card-lift group relative flex h-full flex-col overflow-hidden rounded-3xl ${layout === 'row' ? 'lg:flex-row' : ''}`}>
      <div className={`svc-visual relative grid shrink-0 place-items-center overflow-hidden ${wide ? 'h-48' : 'h-44'} ${layout === 'row' ? 'lg:h-auto lg:w-[42%]' : ''}`} style={{ background: `radial-gradient(120% 90% at 50% 0%, ${s.accent}26, transparent 70%), #F5F7FB` }} aria-hidden>
        <div className="dotgrid absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(16,26,57,.12)_1px,transparent_1px)]" />
        <ServiceVisual id={s.id} accent={s.accent} />
      </div>
      <div className="relative flex flex-1 flex-col p-7">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${s.accent}, #7654E8)`, boxShadow: `0 12px 26px -12px ${s.accent}` }}><Icon size={20} /></span>
          <h3 className="text-xl font-extrabold tracking-[-0.02em] text-navy">{s.title}</h3>
        </div>
        <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-slate-600">{s.text}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {s.example ? <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-xs font-semibold text-slate-600"><Star size={12} style={{ color: s.accent }} className="fill-current" />Built: <span className="text-navy">{s.example}</span></span> : <span />}
          <Link to={consultHref(s.title)} className="press inline-flex items-center gap-1.5 text-sm font-bold text-royal hover:text-violet">Discuss this project<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></Link>
        </div>
      </div>
    </div>
  )
}
export function Solutions() {
  // bento on large screens: [web ×2][mobile] / [ai][iot][platforms] / [custom ×3, horizontal]
  const layout = (id: string) => id === 'web' ? 'wide' : id === 'custom' ? 'row' : 'normal'
  const span = { normal: '', wide: 'lg:col-span-2', row: 'md:col-span-2 lg:col-span-3' } as const
  return (
    <section id="solutions" className="relative scroll-mt-16 overflow-hidden bg-white py-24 sm:py-32">
      <div className="pointer-events-none absolute -right-40 top-20 h-[30rem] w-[30rem] rounded-full bg-royal/10 blur-3xl" aria-hidden />
      <Container className="relative">
        <Reveal><p className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-hi/40 bg-cyan-hi/10 px-3.5 py-1.5 text-xs font-bold text-[#0f7f99]"><Star size={12} className="fill-current" />TEKMEN Innovation Solutions · the main branch</p></Reveal>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="What we build" title="Solutions for real problems." gradFrom={3} dark={false} text="TEKMEN Innovation Solutions designs and builds software and connected products end to end. Pick what you need, or tell us the problem and we'll propose the right approach." />
          <Reveal className="mb-12 shrink-0"><Link to={consultHref('Quote request')} className="press group inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-navy/20 hover:bg-royal">Get a free quote<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link></Reveal>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => <Depth key={s.id} delay={(i % 3) * 110} className={`h-full ${span[layout(s.id)]}`}><ServiceCard s={s} layout={layout(s.id)} /></Depth>)}
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------- innovation projects (6th) ---- */
export function InnovationProjects() {
  const { items, status, source } = usePublishedProjects({ division: 'innovation', pageSize: 3 })
  const [first, ...rest] = items.slice(0, 3)
  return (
    <section id="projects" className="scroll-mt-16 bg-mist py-24 sm:py-32">
      <Container>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="Our work" title="Products we have built." gradFrom={1} dark={false} text="Real projects from TEKMEN Innovation Solutions — from child safety to an AI companion for students." />
          <Reveal className="mb-12 shrink-0"><Link to="/portfolio/innovation" className="press group inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-6 py-3.5 text-sm font-bold text-navy shadow-sm hover:border-royal hover:text-royal">View all projects<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link></Reveal>
        </div>
        {status === 'loading' ? <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)}</div>
          : first && <div className="grid gap-7 lg:grid-cols-3 lg:grid-rows-2">
            <Depth className="h-full lg:col-span-2 lg:row-span-2"><FeaturedProjectCard p={first} source={source} /></Depth>
            {rest.map((p, i) => <Depth key={p.id} delay={120 + i * 120} className="h-full"><ProjectCard p={p} source={source} compact /></Depth>)}
          </div>}
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------- how it starts ---- */
const steps = [
  { icon: Lightbulb, title: 'Free consultation', text: 'Tell us about your idea or the problem you want to solve, by call or on WhatsApp. No cost and no commitment.', color: '#5CD6F2' },
  { icon: ClipboardList, title: 'Solution & plan', text: 'We propose an approach, the features that matter first and a clear plan you can decide on.', color: '#315FEA' },
  { icon: Rocket, title: 'Build & launch', text: 'We design, develop and test your product, then launch it with you.', color: '#7654E8' },
]
export function HowItStarts() {
  return (
    <section id="how-it-starts" className="relative scroll-mt-16 overflow-hidden bg-night py-24 text-white sm:py-32">
      <img src="/img/site/hero-join.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-[0.14]" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-b from-night via-night/70 to-night" aria-hidden />
      <div className="dotgrid absolute inset-0" aria-hidden />
      <Container className="relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead dark eyebrow="How it works" title="How your project starts." gradFrom={3} text="Three simple steps from an idea to a working product." />
          <Depth><div className="-mt-4 flex flex-wrap gap-3">
            <Magnetic><Link to={CONSULT} className="cta-ring press inline-flex items-center gap-2 rounded-full grad-btn px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-royal/40"><CalendarCheck size={17} />Schedule a free consultation</Link></Magnetic>
            <a href={whatsappHref()} target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold hover:bg-white/10"><MessageCircle size={17} />WhatsApp</a>
          </div></Depth>
        </div>
        <StackCards top={110} items={steps.map((s, i) => (
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#16204a] to-[#0f1633] p-8 shadow-2xl shadow-black/40 sm:p-10">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl" style={{ background: s.color }} aria-hidden />
            <div className="relative flex items-start justify-between gap-6">
              <span className="grid h-14 w-14 place-items-center rounded-2xl text-night" style={{ background: s.color }}><s.icon size={26} /></span>
              <span className="text-6xl font-extrabold leading-none tracking-tighter text-white/10 sm:text-7xl">0{i + 1}</span>
            </div>
            <h3 className="relative mt-8 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{s.title}</h3>
            <p className="relative mt-3 max-w-md leading-relaxed text-white/70">{s.text}</p>
          </div>
        ))} />
      </Container>
    </section>
  )
}

