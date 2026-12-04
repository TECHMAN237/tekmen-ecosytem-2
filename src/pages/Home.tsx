import { Link } from 'react-router-dom'
import { CalendarCheck, MessageCircle, Check, Users } from 'lucide-react'
import Hero from '../components/Hero'
import { AboutIntro, EcosystemPillars, EcosystemStatement, Solutions, InnovationProjects, HowItStarts } from '../components/HomeSections'
import { Container, Cta, WordsIn } from '../components/ui'
import { Sheet } from '../components/ScrollMotion'
import { Depth, Tilt3D, Magnetic } from '../components/motion'
import { CONSULT, whatsappHref } from '../data/site'
import { domains } from '../data/community'

/** Community invitation: one photo in a 3D frame (the old three-picture stack is gone). */
export function CommunityBand() {
  return (
    <section id="join-community" className="relative scroll-mt-16 overflow-hidden bg-gradient-to-br from-royal to-violet py-24 text-white sm:py-28">
      <img src="/img/site/hero-community.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-luminosity" aria-hidden />
      <div className="aurora-a absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/15 blur-3xl" aria-hidden />
      <Container className="relative grid items-center gap-14 md:grid-cols-[1.25fr_1fr]">
        <Depth>
          <p className="mb-3 text-sm font-semibold text-white/80">TEKMEN Community</p>
          <h2 className="h-section"><WordsIn text="Your Next Opportunity Starts Here." /></h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">Connect with passionate technology enthusiasts, discover new ideas, develop your skills, and collaborate on meaningful projects.</p>
          <div className="mt-9"><Cta to="/community#join" variant="light">Become a Member</Cta></div>
        </Depth>
        <Depth delay={150}>
          <Tilt3D max={8} className="mx-auto max-w-sm rounded-3xl">
            <div className="relative rounded-3xl" style={{ transformStyle: 'preserve-3d' }}>
              <img src="/img/site/community-band.webp" alt="" loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-3xl border-4 border-white/80 object-cover shadow-2xl shadow-navy/40" />
              <div className="z3 bob absolute -bottom-6 -left-6 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-navy shadow-xl">
                <span className="grid h-10 w-10 place-items-center rounded-xl grad-btn text-white"><Users size={18} /></span>
                <span><span className="block text-lg font-extrabold leading-none">{domains.length}</span><span className="text-xs font-semibold text-slate-500">technology domains</span></span>
              </div>
            </div>
          </Tilt3D>
        </Depth>
      </Container>
    </section>
  )
}

/** Closing call to action used on most pages. */
export function FinalCta() {
  return (
    <section id="start-a-project" className="relative isolate scroll-mt-16 overflow-hidden bg-night py-28 text-center text-white sm:py-32">
      <img src="/img/site/hero-contact.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-[0.16]" aria-hidden />
      <div className="xs-grid -z-10" aria-hidden />
      <div className="xs-rings left-1/2 top-1/2 -z-10" aria-hidden><i /><i /><i /></div>
      <div className="aurora-a absolute left-1/4 top-0 -z-10 h-96 w-96 rounded-full bg-violet/30 blur-3xl" aria-hidden />
      <div className="aurora-b absolute bottom-0 right-1/4 -z-10 h-96 w-96 rounded-full bg-royal/25 blur-3xl" aria-hidden />
      <Container>
        <Depth>
          <p className="mb-4 text-sm font-semibold text-cyan-hi">Have an idea?</p>
          <h2 className="mx-auto max-w-3xl text-[clamp(2.2rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">Let's turn it into a product.</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/70">Book a free consultation with TEKMEN Innovation Solutions. Tell us what you need and we'll tell you how we would build it.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Magnetic><Link to={CONSULT} className="cta-ring press inline-flex items-center gap-2.5 rounded-full grad-btn px-8 py-4 text-base font-bold text-white shadow-xl shadow-royal/40"><CalendarCheck size={19} />Schedule a free consultation</Link></Magnetic>
            <a href={whatsappHref()} target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2.5 rounded-full border border-white/20 px-7 py-4 text-base font-semibold hover:bg-white/10"><MessageCircle size={19} />Chat on WhatsApp</a>
          </div>
          <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-white/65">
            {['Free and without commitment', 'Web, mobile, AI and IoT', 'Based in Buea, Cameroon'].map(t => <li key={t} className="inline-flex items-center gap-2"><Check size={16} className="text-cyan-hi" />{t}</li>)}
          </ul>
        </Depth>
      </Container>
    </section>
  )
}


// Home: the ecosystem first (hero), then About, the four pillars and how they connect,
// then the main branch — TEKMEN Innovation Solutions — with its services, work and process.
// Scroll choreography (docs/motion/nuxcine-scroll-study.md): on desktop the hero holds for one screen
// while About rises over it as a sheet; the statement and the closing call to action reuse the sheet.
export default function Home() {
  return <>
    <div className="relative lg:pb-[100svh]">
      <div className="lg:sticky lg:top-0"><Hero /></div>
    </div>
    <Sheet className="relative z-10 -mt-10 lg:-mt-[100svh]" recede="[data-hero-recede]"><AboutIntro /></Sheet>
    <EcosystemPillars />
    <Sheet className="relative z-10 -mt-10" tilt={3}><EcosystemStatement /></Sheet>
    <Solutions /><InnovationProjects /><HowItStarts /><CommunityBand />
    <Sheet className="relative z-10 -mt-10" tilt={-3}><FinalCta /></Sheet>
  </>
}
