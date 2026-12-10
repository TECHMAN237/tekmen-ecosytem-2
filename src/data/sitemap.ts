// Every page and section anchor a visitor (or TEKMEN AI) can be sent to. Used by the chatbot knowledge
// (scripts/build-knowledge.mjs). Paths starting with /sites/ are the sister sites served by this deployment.
export type SiteLink = { title: string; path: string; about: string }

export const sitemap: SiteLink[] = [
  // ---- main site: home sections
  { title: 'Home', path: '/', about: 'TEKMEN Revolution: one vision, four pillars (Agency, Innovation Solutions, Team, Community). Explore the ecosystem, book a free consultation, discover the solutions of TEKMEN Innovation Solutions, watch the story video.' },
  { title: 'Our story (home)', path: '/#story', about: 'It started with one: Zali Steeve, the first Techman. Then came the connections. One Techman became many.' },
  { title: 'The four pillars', path: '/#ecosystem', about: 'TEKMEN Agency, TEKMEN Innovation Solutions (main branch), TEKMEN Team, TEKMEN Community.' },
  { title: 'Services: solutions for real problems', path: '/#solutions', about: 'What TEKMEN Innovation Solutions builds: web apps, mobile apps, AI, IoT, digital platforms, custom software. Free quote.' },
  { title: 'Products we have built', path: '/#projects', about: 'Featured projects such as RAYDAR and XENA AI.' },
  { title: 'Where your project starts (how a project starts)', path: '/#how-it-starts', about: 'Three steps: free consultation, solution & plan, build & launch. Entry point for apps, AI, IoT and platforms.' },
  { title: 'Join the Community (home)', path: '/#join-community', about: 'Invitation to become a member of TEKMEN Community.' },
  { title: 'Start a project', path: '/#start-a-project', about: 'Book a free consultation or chat on WhatsApp.' },
  // ---- main site: pages
  { title: 'About / Our story', path: '/about', about: 'The full story of TEKMEN Revolution and its founder Zali Steeve, with the story video.' },
  { title: 'Ecosystem', path: '/ecosystem', about: 'The four pillars in detail and how they connect.' },
  { title: 'Portfolio (all projects)', path: '/portfolio', about: 'Projects across the whole ecosystem.' },
  { title: 'Innovation Solutions portfolio', path: '/portfolio/innovation', about: 'Apps, AI, IoT and platforms.' },
  { title: 'Agency portfolio', path: '/portfolio/agency', about: 'TEKMEN Revolution Agency work in three tabs: graphic design visuals, video editing and websites (Tech & Web).' },
  { title: 'Team portfolio', path: '/portfolio/team', about: 'Competitions, hackathons and events, each with its exact result.' },
  { title: 'Community portfolio', path: '/portfolio/community', about: 'Community activities and projects.' },
  { title: 'Team', path: '/team', about: 'TEKMEN Revolution Team: members, competitions and experiences.' },
  { title: 'All team members', path: '/team/members', about: 'Search the full list of members.' },
  { title: 'Join the Team', path: '/team/join', about: 'Apply to join TEKMEN Revolution Team (competitions, products, real clients): send the application directly to the team from the form, or through WhatsApp.' },
  { title: 'Community', path: '/community', about: 'TEKMEN Revolution Community: domains, benefits, activities.' },
  { title: 'Join the Community (registration form)', path: '/community#join', about: 'Register to join TEKMEN Revolution Community: send the registration directly to the team from the form, or through WhatsApp; both generate a TEKMEN badge.' },
  { title: 'Contact', path: '/contact', about: 'WhatsApp, email and location.' },
  { title: 'Book a free consultation', path: '/contact#consultation', about: 'Form to request a free consultation: sent directly to TEKMEN Innovation Solutions from the form, or through WhatsApp or email.' },
  // ---- TEKMEN Agency site (digital presence; prices are shown here)
  { title: 'TEKMEN Agency website', path: '/sites/agency/', about: 'Graphic design, video editing, websites, digital marketing.' },
  { title: 'Agency services overview', path: '/sites/agency/services', about: 'All Agency services.' },
  { title: 'Agency: web & mobile development (prices)', path: '/sites/agency/developpement-web', about: 'Website packages and prices (landing page, showcase, corporate, e-commerce, mobile app), maintenance subscriptions, FAQ.' },
  { title: 'Agency: graphic design (prices)', path: '/sites/agency/graphic-design', about: 'Graphic design packages and prices, FAQ.' },
  { title: 'Agency: video editing (prices)', path: '/sites/agency/montage-video', about: 'Video editing packages and prices, FAQ.' },
  { title: 'Agency: digital marketing', path: '/sites/agency/marketing-digital', about: 'Social media and advertising campaigns.' },
  { title: 'Agency portfolio (creative work)', path: '/sites/agency/portfolio', about: 'Posters, flyers, videos and web projects.' },
  { title: 'Agency testimonials', path: '/sites/agency/testimonials', about: 'Client feedback shown on the Agency site.' },
  // ---- TEKMEN Innovation Solutions site
  { title: 'TEKMEN Innovation Solutions website', path: '/sites/innovation/', about: 'Technology solutions: web, mobile, AI, IoT.' },
  { title: 'Innovation Solutions services', path: '/sites/innovation/services', about: 'Technology services in detail.' },
  { title: 'Innovation Solutions work', path: '/sites/innovation/work', about: 'Case studies and projects.' },
  { title: 'Innovation Solutions contact', path: '/sites/innovation/contact', about: 'Start a technology project.' },
]
