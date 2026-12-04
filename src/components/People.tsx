import { Link } from 'react-router-dom'
import { Linkedin, ArrowUpRight } from 'lucide-react'
import { members, type Member } from '../data/team'
import { Container, Reveal, RevealImage, SectionHead, Cta, stagger } from './ui'

export function Avatar({ m, className = '' }: { m: Member; className?: string }) {
  if (m.photo) return <img src={m.photo} alt={`Portrait of ${m.name}`} loading="lazy" decoding="async" className={`object-cover object-top ${className}`} />
  const initials = m.name.split(' ').map(w => w[0]).slice(0, 2).join('')
  return <div className={`grid place-items-center grad-btn text-3xl font-extrabold text-white ${className}`} aria-label={m.name}>{initials}</div>
}
export function TeamMemberCard({ m }: { m: Member }) {
  return (
    <Link to={`/team/members/${m.id}`} className="card card-lift group block h-full overflow-hidden rounded-2xl">
      <div className="overflow-hidden"><Avatar m={m} className="card-media aspect-[4/4.3] w-full" /></div>
      <div className="p-6">
        <span className="rounded-full bg-violet/10 px-3 py-1 text-xs font-semibold text-violet">{m.role}</span>
        <h3 className="mt-3 text-lg font-bold text-navy">{m.name}</h3>
        <p className="mt-1 text-xs font-semibold text-royal">{m.expertise}</p>
        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">{m.bio}</p>
      </div>
    </Link>
  )
}
export function TeamPreview({ limit = 4, showAll = true, eyebrow = "TEKMEN Team", title = "Driven by Talent. United by Innovation.", text = "Meet the people representing TEKMEN Revolution in the technology ecosystem." }: { limit?: number; showAll?: boolean; eyebrow?: string; title?: string; text?: string }) {
  return (
    <section className="bg-mist py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow={eyebrow} title={title} text={text} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{members.slice(0, limit).map((m, i) => <Reveal key={m.id} delay={stagger(i)} className="h-full"><TeamMemberCard m={m} /></Reveal>)}</div>
        {showAll && <div className="mt-10"><Cta to="/team/members">View All Members</Cta></div>}
      </Container>
    </section>
  )
}
export function FounderSection() {
  const founder = members.find(m => m.founder)!
  const others = members.filter(m => !m.founder)
  return (
    <section className="bg-white py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow="Leadership" title="The People Behind the Revolution." />
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
          <Reveal>
            <article className="overflow-hidden rounded-3xl bg-navy text-white shadow-2xl shadow-navy/25">
              {founder.photo ? <RevealImage src={founder.photo} alt={`Portrait of ${founder.name}`} className="aspect-[4/4.2] w-full" imgClassName="object-top" /> : <Avatar m={founder} className="aspect-[4/4.2] w-full" />}
              <div className="p-7">
                <p className="text-sm font-semibold text-cyan-hi">Founder & CEO</p>
                <h3 className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">Steeve Zali</h3><p className="text-sm text-white/60">Known as TECHMAN</p>
                <p className="mt-4 text-sm leading-relaxed text-white/75">{founder.bio}</p>
                {founder.linkedin && <a href={founder.linkedin} target="_blank" rel="noreferrer" className="press mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/15"><Linkedin size={16} />LinkedIn</a>}
              </div>
            </article>
          </Reveal>
          <div className="grid content-start gap-6 sm:grid-cols-2">
            {others.map((m, i) => (
              <Reveal key={m.id} delay={stagger(i + 1)} className="h-full">
                <Link to={`/team/members/${m.id}`} className="card card-lift group block h-full overflow-hidden rounded-2xl">
                  <div className="overflow-hidden"><Avatar m={m} className="card-media aspect-[4/3.4] w-full" /></div>
                  <div className="p-6"><h3 className="text-lg font-bold text-navy">{m.name}</h3><p className="text-xs font-semibold text-royal">{m.role}</p><p className="mt-2.5 text-sm leading-relaxed text-slate-600">{m.bio}</p></div>
                </Link>
              </Reveal>
            ))}
            <Reveal delay={stagger(others.length + 1)} className="sm:col-span-2">
              <div className="flex flex-col gap-4 rounded-2xl bg-mist p-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm leading-relaxed text-slate-600"><strong className="text-navy">Want to build with us?</strong> TEKMEN Team welcomes developers, designers and creators.</p>
                <div className="flex shrink-0 gap-2">
                  <Cta to="/team/members" variant="dark" arrow={false}>All members</Cta>
                  <Link to="/team/join" className="press inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-sm font-semibold text-royal hover:bg-royal/5">Join the team<ArrowUpRight size={15} /></Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  )
}
