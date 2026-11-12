import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { HubAssistant } from './components/Assistant'
import { ScrollProgress } from './components/ui'
import Home from './pages/Home'
import { EcosystemPage, AboutPage, TeamPage, MembersPage, MemberDetail, JoinTeamPage, CommunityPage, ContactPage, PortfolioPage, NotFound } from './pages/Simple'

const titles: Record<string, string> = { 
  '/': 'TEKMEN Revolution — One Vision. Four Pillars.', 
  '/ecosystem': 'Ecosystem — TEKMEN Revolution', 
  '/portfolio': 'Technology Portfolio — TEKMEN Innovation Solutions',
  '/about': 'Our Story — TEKMEN Revolution', 
  '/team': 'Team — TEKMEN Revolution', 
  '/team/members': 'All Members — TEKMEN Revolution', 
  '/team/join': 'Join the Team — TEKMEN Revolution', 
  '/community': 'Community — TEKMEN Revolution', 
  '/contact': 'Initiate a Project — TEKMEN Revolution' 
}
function RouteEffects() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (pathname.startsWith('/sites/')) {
      window.location.replace(pathname + (hash || ''))
      return
    }
    document.title = titles[pathname] ?? 'TEKMEN Revolution'
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 50); else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center text-slate-600">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-royal border-t-transparent mb-3" />
      <p className="text-sm font-medium">Loading TEKMEN platform...</p>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  return <>
    <RouteEffects /><ScrollProgress /><Navbar />
    <main id="main" key={pathname} className="page-in"><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/ecosystem" element={<EcosystemPage />} />
      <Route path="/portfolio" element={<PortfolioPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/team" element={<TeamPage />} />
      <Route path="/team/members" element={<MembersPage />} />
      <Route path="/team/join" element={<JoinTeamPage />} />
      <Route path="/team/members/:id" element={<MemberDetail />} />
      <Route path="/community" element={<CommunityPage />} />
      <Route path="/contact" element={<ContactPage />} />
      
      {/* Direct routes to Innovation Solutions sister site pages */}
      <Route path="/innovation" element={<ExternalRedirect to="/sites/innovation/" />} />
      <Route path="/services" element={<ExternalRedirect to="/sites/innovation/services" />} />
      <Route path="/work" element={<ExternalRedirect to="/sites/innovation/work" />} />
      <Route path="/agency" element={<ExternalRedirect to="/sites/agency/" />} />
      <Route path="/sites/innovation/*" element={<ExternalRedirect to={window.location.pathname} />} />
      <Route path="/sites/agency/*" element={<ExternalRedirect to={window.location.pathname} />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes></main>
    <Footer /><HubAssistant />
  </>
}
