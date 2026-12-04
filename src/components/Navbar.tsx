import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, CalendarCheck, MessageCircle } from 'lucide-react'
import { nav, CONSULT, whatsappHref } from '../data/site'

const isActive = (to: string, pathname: string) =>
  to.startsWith('/#') ? pathname === '/' : pathname === to || pathname.startsWith(to + '/')

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const { pathname, hash } = useLocation()
  useEffect(() => { setOpen(false) }, [pathname, hash])
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 24); f()
    window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <header className={`nav-in fixed inset-x-0 top-0 z-40 transition ${solid || open ? 'bg-night/90 shadow-lg shadow-black/20 backdrop-blur-md' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 text-white" aria-label="TEKMEN Revolution home">
          <img src="/img/logo.png" alt="" className="h-9 w-9 rounded-lg" />
          <span className="text-sm font-extrabold tracking-wide">TEKMEN <span className="font-medium text-white/70">Revolution</span></span>
        </Link>
        <nav className="hidden items-center lg:flex" aria-label="Main">
          {nav.map(n => {
            const on = isActive(n.to, pathname)
            return <Link key={n.to} to={n.to} aria-current={on ? 'page' : undefined} className={`link-u px-3 py-2 text-sm font-medium transition-colors ${on ? 'active text-white' : 'text-white/70 hover:text-white'}`}>{n.label}</Link>
          })}
        </nav>
        <Link to={CONSULT} className="cta-ring press hidden shrink-0 items-center gap-2 rounded-full grad-btn px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-royal/30 lg:inline-flex"><CalendarCheck size={16} />Free consultation</Link>
        <button className="press rounded-lg p-2 text-white hover:bg-white/10 lg:hidden" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        // Scrolls on its own when taller than the screen (small phones, landscape); Lenis leaves it alone.
        <nav data-lenis-prevent className="menu-in max-h-[calc(100svh-4rem)] overflow-y-auto overscroll-contain border-t border-white/10 px-5 pb-6 pt-3 lg:hidden" aria-label="Mobile">
          {nav.map(n => <Link key={n.to} to={n.to} className={`press block rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10 ${isActive(n.to, pathname) ? 'bg-white/[0.06] text-white' : 'text-white/80'}`}>{n.label}</Link>)}
          <div className="mt-4 grid gap-2">
            <Link to={CONSULT} className="press inline-flex items-center justify-center gap-2 rounded-full grad-btn px-5 py-3.5 text-sm font-bold text-white"><CalendarCheck size={17} />Schedule a free consultation</Link>
            <a href={whatsappHref()} target="_blank" rel="noreferrer" className="press inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-3.5 text-sm font-semibold text-white"><MessageCircle size={17} />Chat on WhatsApp</a>
          </div>
        </nav>
      )}
    </header>
  )
}
