import { useMemo, useState, type FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Search, Linkedin, ArrowLeft, MessageCircle, Mail, MapPin, CalendarCheck, Check, Clock } from 'lucide-react'
import { Container, Cta, SectionHead, Reveal, stagger } from '../components/ui'
import { PageHero } from '../components/PageHero'
import { Depth, Tilt3D } from '../components/motion'
import { BranchCard } from '../components/Ecosystem'
import Story from '../components/Story'
import { TeamPreview, TeamMemberCard, Avatar } from '../components/People'
import { TeamExperiences, ProjectGallery, PosterMarquee } from '../components/Impact'
import { CommunityDomains, CommunityBenefits, CommunityRegistration } from '../components/CommunityParts'
import { CommunityBand, FinalCta } from './Home'
import { EcosystemStatement } from '../components/HomeSections'
import { NetworkVisual } from '../components/NetworkVisual'
import { StoryVideoButton } from '../components/StoryVideo'
import { JoinTeamBand, JoinTeamForm } from '../components/JoinTeam'
import { branches, contact, services, CONSULT, whatsappHref } from '../data/site'
import { members } from '../data/team'
import { requestsEnabled, splitContact, submitRequest } from '../lib/requests'
import { Honeypot, RequestSent, SendChoice } from '../components/SendChoice'

export function EcosystemPage() {
  return <>
    <PageHero eyebrow="Ecosystem" title="Four pillars. One connected ecosystem." image="/img/site/hero-ecosystem.webp"
      text="TEKMEN Innovation Solutions is the main branch, supported by creative services, competitive talent and a learning community.">
      <Cta to={CONSULT}>Schedule a free consultation</Cta><Cta to="/portfolio" variant="ghost" arrow={false}>See the portfolio</Cta>
    </PageHero>
    <section className="bg-mist py-24"><Container><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {[...branches].sort((a, b) => (a.id === 'innovation' ? -1 : b.id === 'innovation' ? 1 : 0)).map((b, i) => <Depth key={b.id} delay={stagger(i)} className="h-full"><Tilt3D max={7} className="h-full rounded-2xl"><BranchCard b={b} /></Tilt3D></Depth>)}
    </div></Container></section>
    <EcosystemStatement />
    <PosterMarquee />
    <ProjectGallery /><FinalCta />
  </>
}
export function AboutPage() {
  const ideas = [['Technology', 'TEKMEN builds and uses technology to solve problems.'], ['People', 'TEKMEN brings together different talents and creates opportunities.'], ['Impact', 'TEKMEN aims to transform ideas into meaningful results.']]
  return <>
    <PageHero eyebrow="Our story" title="It started with one. Then came the connections."
      visual={<NetworkVisual className="h-full w-full" originX={0.7} originY={0.45} count={56} spanX={[0.34, 0.98]} />}
      text="Zali Steeve was the first Techman. One Techman became many, and together we came to create a revolution through technology.">
      <StoryVideoButton label="Watch our video" tone="dark" />
      <Cta to={CONSULT}>Work with us</Cta><Cta to="/team" variant="ghost" arrow={false}>Meet the team</Cta>
    </PageHero>
    <Story full />
    <section className="bg-mist py-24"><Container className="grid gap-6 md:grid-cols-3">{ideas.map(([t, d], i) => (
      <Depth key={t} delay={stagger(i)}><Tilt3D className="rounded-2xl"><div className="card rounded-2xl p-8"><h3 className="text-2xl font-extrabold tracking-[-0.02em] text-navy">{t}</h3><p className="mt-3 text-slate-600">{d}</p></div></Tilt3D></Depth>
    ))}</Container></section>
    <FinalCta />
  </>
}
export function TeamPage() {
  return <>
    <PageHero eyebrow="TEKMEN Team" title="Driven by Talent. United by Innovation." image="/img/site/hero-team.webp"
      text="Meet the people representing TEKMEN Revolution in the technology ecosystem.">
      <Cta to="/team/join">Join the Team</Cta><Cta to="/team/members" variant="ghost" arrow={false}>View All Members</Cta>
    </PageHero>
    <TeamPreview limit={6} eyebrow="Members" title="Meet the Team." text="The developers, engineers and creators who represent TEKMEN." /><JoinTeamBand /><TeamExperiences /><CommunityBand />
  </>
}
export function MembersPage() {
  const [q, setQ] = useState(''); const [role, setRole] = useState('All')
  const roles = ['All', ...Array.from(new Set(members.map(m => m.role)))]
  const list = useMemo(() => members.filter(m => (role === 'All' || m.role === role) && (m.name + m.expertise).toLowerCase().includes(q.toLowerCase())), [q, role])
  return <>
    <PageHero eyebrow="TEKMEN Team" title="All Members" text="Search by name or filter by role." image="/img/site/hero-members.webp" />
    <section className="bg-mist py-16"><Container>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1"><span className="sr-only">Search by name</span><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name…" className="w-full rounded-full border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-royal" /></label>
        <label><span className="sr-only">Filter by role</span><select value={role} onChange={e => setRole(e.target.value)} className="w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-sm outline-none focus:border-royal sm:w-56">{roles.map(r => <option key={r}>{r}</option>)}</select></label>
      </div>
      {list.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((m, i) => <Depth key={m.id} delay={stagger(i)} className="h-full"><TeamMemberCard m={m} /></Depth>)}</div> : <p className="py-10 text-center text-slate-500">No members match your search.</p>}
    </Container></section>
    <JoinTeamBand />
  </>
}
export function MemberDetail() {
  const { id } = useParams(); const m = members.find(x => x.id === id)
  if (!m) return <><PageHero eyebrow="Team" title="Member not found" text="This profile doesn't exist." image="/img/site/hero-member.webp"><Cta to="/team/members">Back to all members</Cta></PageHero></>
  return <>
    <PageHero eyebrow={m.role} title={m.name} text={m.expertise} image="/img/site/hero-member.webp">
      <Cta to="/team/members" variant="ghost" arrow={false}><ArrowLeft size={16} />All members</Cta>
    </PageHero>
    <section className="bg-white py-20"><Container className="grid items-start gap-12 md:grid-cols-[0.8fr_1.2fr]">
      <Depth><Tilt3D max={8} className="rounded-3xl"><Avatar m={m} className="aspect-[4/4.3] w-full rounded-3xl shadow-2xl shadow-navy/20" /></Tilt3D></Depth>
      <Reveal><span className="rounded-full bg-violet/10 px-3 py-1 text-xs font-semibold text-violet">{m.role}</span>
        <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.02em] text-navy">{m.name}</h2><p className="mt-2 font-semibold text-royal">{m.expertise}</p>
        <p className="mt-5 text-lg leading-relaxed text-slate-600">{m.bio}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {m.linkedin && <a href={m.linkedin} target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2 rounded-full border border-navy/15 px-5 py-3 text-sm font-semibold text-navy hover:bg-navy hover:text-white"><Linkedin size={16} />LinkedIn</a>}
          <Cta to={CONSULT}>Work with the team</Cta>
        </div></Reveal>
    </Container></section>
  </>
}
export function CommunityPage() {
  return <>
    <PageHero eyebrow="TEKMEN Community" title="Learn Together. Build Together. Grow Together." image="/img/site/hero-community.webp"
      text="Join a growing network of technology enthusiasts, developers, innovators, and creators who share knowledge, build projects, and create opportunities.">
      <Cta to="#join">Join Our Community</Cta>
    </PageHero>
    <CommunityDomains /><CommunityBenefits />
    <section className="bg-mist py-16"><Container><SectionHead eyebrow="Activities" title="Community activities" text="Workshops, online discussions, learning sessions, project collaborations, technical challenges and meetups are planned. None are presented as past events until they happen." /></Container></section>
    <CommunityRegistration />
  </>
}

/* ----------------------------------------------------------- contact & consultation ---- */
const slots = ['Morning (8:00–12:00)', 'Afternoon (12:00–17:00)', 'Evening (17:00–20:00)']
export function ContactPage() {
  const [params] = useSearchParams()
  const preset = params.get('service') ?? ''
  const base = [...services.map(s => s.title), 'Quote request', 'Not sure yet', 'Other']
  const options = preset && !base.includes(preset) ? [preset, ...base] : base
  const [f, setF] = useState({ name: '', reach: '', service: preset, date: '', slot: '', project: '' })
  const [err, setErr] = useState<Record<string, string>>({}); const [sent, setSent] = useState<'' | 'wa' | 'mail'>('')
  const [hp, setHp] = useState(''); const [busy, setBusy] = useState(false); const [sendError, setSendError] = useState(''); const [ref, setRef] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }))
  const today = new Date().toISOString().slice(0, 10)
  const validate = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 2) e.name = 'Please enter your name.'
    const r = f.reach.trim()
    if (r.includes('@') ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r) : !/^\+?\d{8,15}$/.test(r.replace(/[\s().-]/g, ''))) e.reach = 'Add a valid email or WhatsApp number so we can confirm.'
    if (!f.service) e.service = 'Choose what you need.'
    if (f.date && f.date < today) e.date = 'Choose today or a later date.'
    if (f.project.trim().length < 15) e.project = 'Tell us a little about the project (at least 15 characters).'
    setErr(e); return Object.keys(e).length === 0
  }
  const message = () => [
    "Hello TEKMEN Innovation Solutions, I'd like to schedule a free consultation.", '',
    `Name: ${f.name.trim()}`, `Contact: ${f.reach.trim()}`, `Need: ${f.service}`,
    f.date ? `Preferred date: ${new Date(f.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Preferred date: flexible',
    `Preferred time: ${f.slot || 'flexible'}`, '', 'About the project:', f.project.trim(),
  ].join('\n')
  const viaBackend = async (e: FormEvent) => {
    e.preventDefault(); setSendError('')
    if (!requestsEnabled) return viaWhatsApp()
    if (!validate() || busy) return
    setBusy(true)
    try {
      setRef(await submitRequest('consultation', { full_name: f.name.trim(), ...splitContact(f.reach), topic: f.service, message: f.project.trim(), preferred_date: f.date || undefined, preferred_time: f.slot || undefined, company_website: hp }))
    } catch (x) { setSendError((x as Error).message) } finally { setBusy(false) }
  }
  const viaWhatsApp = () => { if (!validate()) return; setSent('wa'); window.open(whatsappHref(message()), '_blank', 'noopener') }
  const viaEmail = () => { if (!validate()) return; setSent('mail'); window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent('Free consultation request')}&body=${encodeURIComponent(message())}` }
  const field = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-navy outline-none transition focus:border-royal focus:ring-4 focus:ring-royal/15'
  const E = ({ k }: { k: string }) => err[k] ? <p role="alert" className="mt-1 text-xs font-medium text-red-600">{err[k]}</p> : null

  return <>
    <PageHero eyebrow="Contact" title="Let's build something together." image="/img/site/hero-contact.webp"
      text="Schedule a free consultation with TEKMEN Innovation Solutions, or simply say hello.">
      <a href={whatsappHref()} target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"><MessageCircle size={16} />Chat on WhatsApp now</a>
    </PageHero>
    <section id="consultation" className="scroll-mt-16 bg-mist py-20"><Container className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
      <Depth>
        {ref ? <div className="card rounded-3xl p-3 sm:p-4"><RequestSent reference={ref} title="Consultation request received"
          text={<>Thank you, {f.name.trim().split(' ')[0]}. TEKMEN Innovation Solutions will confirm the date and time with you {f.reach.includes('@') ? 'by email' : 'on WhatsApp'}. Keep this reference.</>}
          onAgain={() => { setRef(''); setF({ name: '', reach: '', service: '', date: '', slot: '', project: '' }) }} againLabel="Book another consultation" /></div> :
        <form onSubmit={viaBackend} noValidate className="card relative rounded-3xl p-7 sm:p-10">
          <Honeypot value={hp} onChange={setHp} />
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-royal"><CalendarCheck size={17} />Free consultation</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-navy">Book a free consultation</h2>
          <p className="mt-2 text-slate-600">Pick what you need and when suits you. We confirm the exact time with you on WhatsApp or by email.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-navy">Full name *<input className={field} value={f.name} onChange={set('name')} autoComplete="name" /><E k="name" /></label>
            <label className="text-sm font-semibold text-navy">Email or WhatsApp *<input className={field} value={f.reach} onChange={set('reach')} autoComplete="email" /><E k="reach" /></label>
            <label className="text-sm font-semibold text-navy sm:col-span-2">What do you need? *<select className={field} value={f.service} onChange={set('service')}><option value="">Select…</option>{options.map(o => <option key={o}>{o}</option>)}</select><E k="service" /></label>
            <label className="text-sm font-semibold text-navy">Preferred date <span className="font-normal text-slate-400">(optional)</span><input type="date" min={today} className={field} value={f.date} onChange={set('date')} /><E k="date" /></label>
            <label className="text-sm font-semibold text-navy">Preferred time <span className="font-normal text-slate-400">(optional)</span><select className={field} value={f.slot} onChange={set('slot')}><option value="">Flexible</option>{slots.map(s => <option key={s}>{s}</option>)}</select></label>
            <label className="text-sm font-semibold text-navy sm:col-span-2">About your project *<textarea rows={5} maxLength={1200} className={field} value={f.project} onChange={set('project')} placeholder="What problem should it solve? Who will use it? Any deadline?" /><E k="project" /></label>
          </div>
          <div className="mt-7">
            <SendChoice busy={busy} error={sendError} onWhatsApp={viaWhatsApp} backendLabel="Book my consultation" whatsappLabel="Request via WhatsApp"
              extra={<> You can also <button type="button" onClick={viaEmail} className="inline-flex items-center gap-1 font-semibold text-royal hover:underline"><Mail size={12} />request it by email</button>.</>} />
          </div>
          {sent && <p role="status" className="mt-4 rounded-xl bg-royal/5 p-3 text-sm font-medium text-navy">{sent === 'wa' ? 'WhatsApp opened with your request. Press send there to confirm it.' : 'Your email app opened with your request. Press send there to confirm it.'}</p>}
        </form>}
      </Depth>
      <div className="space-y-5">
        <Depth delay={120}><div className="rounded-3xl bg-night p-7 text-white">
          <h3 className="text-lg font-bold">What happens next</h3>
          <ul className="mt-4 space-y-4 text-sm text-white/75">
            {[['We confirm a time', 'You get a reply to fix the date and time of the call.'], ['We listen', 'You explain the idea or problem; we ask the right questions.'], ['You get a proposal', 'We suggest an approach and the next steps. No commitment.']].map(([t, d]) => (
              <li key={t} className="flex gap-3"><Check size={18} className="mt-0.5 shrink-0 text-cyan-hi" /><span><strong className="block text-white">{t}</strong>{d}</span></li>
            ))}
          </ul>
        </div></Depth>
        <Depth delay={200}><a href={whatsappHref()} target="_blank" rel="noreferrer" className="card card-lift flex items-center gap-4 rounded-2xl p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#25D366]/15 text-[#128C7E]"><MessageCircle /></span><div><p className="font-bold text-navy">WhatsApp</p><p className="text-sm text-slate-600">{contact.whatsappDisplay}</p></div></a></Depth>
        <Depth delay={260}><a href={`mailto:${contact.email}`} className="card card-lift flex items-center gap-4 rounded-2xl p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-royal/10 text-royal"><Mail /></span><div className="min-w-0"><p className="font-bold text-navy">Email</p><p className="break-all text-sm text-slate-600">{contact.email}</p></div></a></Depth>
        <Depth delay={320}><div className="card flex items-center gap-4 rounded-2xl p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-violet/10 text-violet"><MapPin /></span><div><p className="font-bold text-navy">Based in</p><p className="text-sm text-slate-600">{contact.location}</p></div></div></Depth>
        <p className="flex items-center gap-2 px-2 text-xs text-slate-500"><Clock size={14} />Consultations are free and without commitment.</p>
      </div>
    </Container></section>
  </>
}
export function NotFound() {
  return <PageHero eyebrow="404" title="Page not found" text="That page doesn't exist or has moved." image="/img/site/hero-404.webp"><Cta to="/">Back home</Cta><Cta to={CONSULT} variant="ghost" arrow={false}>Book a consultation</Cta></PageHero>
}

export function JoinTeamPage() {
  return <>
    <PageHero eyebrow="TEKMEN Team" title="Join the Team." image="/img/site/hero-join.webp"
      text="Competitions, products and real clients — tell us what you can bring and we'll get back to you." />
    <section className="bg-mist py-20"><Container><Depth><JoinTeamForm /></Depth></Container></section>
  </>
}
