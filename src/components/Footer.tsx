import { Link } from 'react-router-dom'
import { Linkedin, Github, Mail, MessageCircle, MapPin, CalendarCheck, ArrowRight } from 'lucide-react'
import { contact, social, nav, branches, CONSULT, whatsappHref } from '../data/site'
import { Container } from './ui'

export default function Footer() {
  const col = 'text-sm text-white/65 transition-colors hover:text-white'
  return (
    <footer className="bg-navy text-white">
      {/* call to action on every page */}
      <div className="border-b border-white/10">
        <Container className="flex flex-col items-start justify-between gap-5 py-10 md:flex-row md:items-center">
          <div><p className="text-xl font-extrabold tracking-[-0.02em] sm:text-2xl">Have a project in mind?</p><p className="mt-1 text-sm text-white/65">TEKMEN Innovation Solutions — web, mobile, AI and IoT. The first consultation is free.</p></div>
          <div className="flex flex-wrap gap-3">
            <Link to={CONSULT} className="cta-ring press inline-flex items-center gap-2 rounded-full grad-btn px-6 py-3 text-sm font-bold text-white"><CalendarCheck size={16} />Schedule a free consultation</Link>
            <a href={whatsappHref()} target="_blank" rel="noreferrer" className="press group inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold hover:bg-white/10"><MessageCircle size={16} />WhatsApp<ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" /></a>
          </div>
        </Container>
      </div>
      <Container className="grid gap-10 py-16 md:grid-cols-[1.3fr_1fr_1.2fr_1.3fr]">
        <div>
          <div className="flex items-center gap-2.5"><img src="/img/logo.png" alt="" className="h-10 w-10 rounded-lg" /><span className="font-extrabold">TEKMEN Revolution</span></div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">One Techman became many. Together, we are building a revolution.</p>
          <div className="mt-6 flex gap-2.5">
            <a href={social.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="press rounded-full bg-white/10 p-2.5 hover:bg-white/20"><Linkedin size={16} /></a>
            <a href={social.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="press rounded-full bg-white/10 p-2.5 hover:bg-white/20"><Github size={16} /></a>
          </div>
        </div>
        <div><h3 className="mb-4 text-sm font-bold">Navigate</h3><ul className="space-y-2.5">{nav.map(n => <li key={n.to}><Link className={col} to={n.to}>{n.label}</Link></li>)}</ul></div>
        <div><h3 className="mb-4 text-sm font-bold">The four pillars</h3><ul className="space-y-2.5">
          {branches.map(b => {
            const inner = <><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: b.accent }} aria-hidden />{b.title}</>
            return <li key={b.id}>{b.external ? <a className={`${col} inline-flex items-center gap-2.5`} href={b.to}>{inner}</a> : <Link className={`${col} inline-flex items-center gap-2.5`} to={b.to}>{inner}</Link>}</li>
          })}
        </ul></div>
        <div><h3 className="mb-4 text-sm font-bold">Contact</h3><ul className="space-y-2.5 text-sm text-white/65">
          <li className="flex items-center gap-2.5"><Mail size={14} className="shrink-0" /><a className="break-all transition-colors hover:text-white" href={`mailto:${contact.email}`}>{contact.email}</a></li>
          <li className="flex items-center gap-2.5"><MessageCircle size={14} className="shrink-0" /><a className="transition-colors hover:text-white" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer">{contact.whatsappDisplay}</a></li>
          <li className="flex items-center gap-2.5"><MapPin size={14} className="shrink-0" />{contact.location}</li></ul></div>
      </Container>
      <div className="border-t border-white/10 py-6 text-center text-xs text-white/50"><Container>© {new Date().getFullYear()} TEKMEN Revolution. All rights reserved. Building Technology. Empowering People. Creating Impact.</Container></div>
    </footer>
  )
}
