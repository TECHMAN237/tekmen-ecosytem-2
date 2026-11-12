import { useEffect, useState, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, ChevronDown, ExternalLink } from 'lucide-react'
import { nav, type NavItem } from '../data/site'
import { Cta } from './ui'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  useEffect(() => { 
    setOpen(false)
    setActiveDropdown(null)
  }, [pathname])

  useEffect(() => {
    const f = () => setSolid(window.scrollY > 24); f()
    window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveDropdown(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className={`nav-in fixed inset-x-0 top-0 z-40 transition duration-200 ${solid || open ? 'border-b border-white/10 bg-[#070C1D]/92 shadow-lg backdrop-blur-md' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-white" aria-label="TEKMEN Revolution home">
          <img src="/img/logo.png" alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-lg" />
          <span className="text-sm font-extrabold tracking-wide">TEKMEN <span className="font-medium text-white/75">Revolution</span></span>
        </Link>
        
        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main" ref={dropdownRef}>
          {nav.map(n => {
            const isExternal = n.external || n.to.startsWith('/sites/')
            if (n.subItems && n.subItems.length > 0) {
              const isOpen = activeDropdown === n.label
              return (
                <div key={n.label} className="relative group">
                  <div className="flex items-center">
                    <a
                      href={n.to}
                      className="link-u flex items-center gap-1 px-3 py-2 text-sm font-medium text-white/80 transition hover:text-white"
                    >
                      <span>{n.label}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveDropdown(isOpen ? null : n.label)}
                      className="p-1 text-white/60 hover:text-white transition"
                      aria-label={`Toggle ${n.label} menu`}
                      aria-expanded={isOpen}
                    >
                      <ChevronDown size={14} className={`transition duration-200 ${isOpen ? 'rotate-180 text-cyan-hi' : ''}`} />
                    </button>
                  </div>

                  {/* Dropdown Menu for Innovation Solutions Pages */}
                  <div className={`absolute left-0 top-full mt-1 w-56 rounded-2xl border border-white/15 bg-[#091228]/95 p-2 shadow-2xl backdrop-blur-xl transition duration-200 ${
                    isOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0'
                  }`}>
                    <div className="px-3 py-1.5 border-b border-white/10 mb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-hi">TEKMEN Innovation</p>
                      <p className="text-[11px] text-white/60">Dedicated Platform Pages</p>
                    </div>
                    {n.subItems.map(sub => (
                      <a
                        key={sub.to}
                        href={sub.to}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white transition"
                      >
                        <span>{sub.label}</span>
                        <ExternalLink size={12} className="text-white/40" />
                      </a>
                    ))}
                  </div>
                </div>
              )
            }

            if (isExternal) {
              return (
                <a
                  key={n.to}
                  href={n.to}
                  className="link-u px-3 py-2 text-sm font-medium text-white/75 transition hover:text-white"
                >
                  {n.label}
                </a>
              )
            }

            return (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) => `link-u px-3 py-2 text-sm font-medium transition ${isActive ? 'active text-white' : 'text-white/70 hover:text-white'}`}
              >
                {n.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          <Cta to="/contact?type=build" arrow={false} className="!py-2.5">Build Your App</Cta>
        </div>

        <button className="rounded-lg p-2 text-white lg:hidden" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {open && (
        <nav className="max-h-[85vh] overflow-y-auto border-t border-white/10 px-5 pb-6 pt-3 lg:hidden" aria-label="Mobile">
          {nav.map(n => {
            const isExternal = n.external || n.to.startsWith('/sites/')
            return (
              <div key={n.to} className="border-b border-white/5 py-1">
                {isExternal ? (
                  <a
                    href={n.to}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-base font-medium text-white/90 hover:bg-white/10"
                  >
                    <span>{n.label}</span>
                    <ExternalLink size={14} className="text-white/50" />
                  </a>
                ) : (
                  <NavLink
                    to={n.to}
                    end={n.to === '/'}
                    className="block rounded-lg px-3 py-2.5 text-base font-medium text-white/85 hover:bg-white/10"
                  >
                    {n.label}
                  </NavLink>
                )}

                {/* Sub-items for mobile */}
                {n.subItems && (
                  <div className="ml-4 mt-1 space-y-1 border-l-2 border-cyan-hi/40 pl-3 pb-2">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-cyan-hi">Pages</p>
                    {n.subItems.map(sub => (
                      <a
                        key={sub.to}
                        href={sub.to}
                        className="block rounded-lg py-1 px-2 text-xs font-medium text-white/75 hover:text-white"
                      >
                        {sub.label} &rarr;
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <div className="mt-4 flex flex-col gap-2">
            <Cta to="/contact?type=build" arrow={false} className="w-full">Build Your App</Cta>
            <Cta to="/community#join" variant="ghost" arrow={false} className="w-full">Join Our Community</Cta>
          </div>
        </nav>
      )}
    </header>
  )
}
