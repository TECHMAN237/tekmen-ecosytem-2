import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { HubAssistant } from './components/Assistant'
import { ScrollProgress } from './components/ui'
import { SmoothScroll } from './components/ScrollMotion'
import { scroller } from './lib/scrollState'
import Home from './pages/Home'
import { EcosystemPage, AboutPage, TeamPage, MembersPage, MemberDetail, JoinTeamPage, CommunityPage, ContactPage, NotFound } from './pages/Simple'
import { PortfolioPage, ProjectDetailPage } from './pages/Portfolio'

// The admin dashboard is a separate chunk: public visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'))

const titles: Record<string, string> = { '/': 'TEKMEN Revolution — One Vision. Four Pillars.', '/ecosystem': 'Ecosystem — TEKMEN Revolution', '/about': 'Our Story — TEKMEN Revolution', '/team': 'Team — TEKMEN Revolution', '/team/members': 'All Members — TEKMEN Revolution', '/team/join': 'Join the Team — TEKMEN Revolution', '/community': 'Community — TEKMEN Revolution', '/contact': 'Contact — TEKMEN Revolution', '/portfolio': 'Portfolio — TEKMEN Revolution' }
function RouteEffects() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    document.title = titles[pathname] ?? 'TEKMEN Revolution'
    // Through the shared scroller so Lenis (when loaded) and native scrolling stay in sync.
    if (hash) setTimeout(() => { const el = document.getElementById(decodeURIComponent(hash.slice(1))); if (el) scroller.toElement(el) }, 80); else scroller.toTop()
  }, [pathname, hash])
  return null
}
export default function App() {
  const { pathname } = useLocation()
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#F6F7FB] text-sm text-slate-500">Loading dashboard…</div>}><AdminApp /></Suspense>
  }
  return <>
    <RouteEffects /><SmoothScroll /><ScrollProgress /><Navbar />
    <main id="main" key={pathname} className="page-in"><Routes>
      <Route path="/" element={<Home />} /><Route path="/ecosystem" element={<EcosystemPage />} /><Route path="/about" element={<AboutPage />} />
      <Route path="/team" element={<TeamPage />} /><Route path="/team/members" element={<MembersPage />} /><Route path="/team/join" element={<JoinTeamPage />} /><Route path="/team/members/:id" element={<MemberDetail />} />
      <Route path="/portfolio" element={<PortfolioPage />} /><Route path="/portfolio/project/:slug" element={<ProjectDetailPage />} /><Route path="/portfolio/:division" element={<PortfolioPage />} />
      <Route path="/community" element={<CommunityPage />} /><Route path="/contact" element={<ContactPage />} /><Route path="*" element={<NotFound />} />
    </Routes></main>
    <Footer /><HubAssistant />
  </>
}
