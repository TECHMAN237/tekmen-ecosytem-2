// Edit this file to update global content. Local copies of both sister sites live in /public/sites.
export const LINKS = { agency: '/sites/agency/', innovation: '/sites/innovation/' }
export const contact = {
  whatsapp: '237674264026', whatsappDisplay: '+237 674 264 026',
  email: 'techmenrevolution@gmail.com', location: 'Buea, Cameroon',
}
export const social = {
  linkedin: 'https://www.linkedin.com/in/steeve-zali-5a70b6379',
  github: 'https://github.com/TECHMAN237',
}
// The ecosystem comes first: Home, then About, then the ecosystem and its work.
export const nav = [
  { to: '/', label: 'Home' }, { to: '/about', label: 'About' }, { to: '/ecosystem', label: 'Ecosystem' },
  { to: '/portfolio', label: 'Portfolio' }, { to: '/team', label: 'Team' }, { to: '/community', label: 'Community' }, { to: '/contact', label: 'Contact' },
]

// Calls to action used across the site.
export const CONSULT = '/contact#consultation'
export const JOIN_COMMUNITY = '/community#join'
export const consultHref = (service?: string) => service ? `/contact?service=${encodeURIComponent(service)}#consultation` : CONSULT
export const whatsappHref = (text = "Hello TEKMEN Innovation Solutions, I'd like to discuss a project.") => `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`

// What TEKMEN Innovation Solutions builds. Examples point to real projects in the portfolio.
export type Service = { id: string; title: string; text: string; icon: 'Globe' | 'Smartphone' | 'BrainCircuit' | 'Cpu' | 'LayoutDashboard' | 'Code2'; example?: string; accent: string }
export const services: Service[] = [
  { id: 'web', title: 'Web applications', icon: 'Globe', accent: '#315FEA', example: 'RAYDAR', text: 'Platforms, portals and dashboards that run in any browser and grow with your organization.' },
  { id: 'mobile', title: 'Mobile applications', icon: 'Smartphone', accent: '#5CD6F2', example: 'UB Campus Hub', text: 'Android and iOS apps people actually use every day, built for real devices and real networks.' },
  { id: 'ai', title: 'AI solutions', icon: 'BrainCircuit', accent: '#7654E8', example: 'XENA AI', text: 'Assistants, automation and computer vision applied to a concrete problem you need solved.' },
  { id: 'iot', title: 'IoT solutions', icon: 'Cpu', accent: '#5CD6F2', example: 'RAYDAR', text: 'Connected devices that sense, locate and alert, linked to the software that acts on the data.' },
  { id: 'platforms', title: 'Digital platforms', icon: 'LayoutDashboard', accent: '#8aa4ff', example: 'Fako Land & Property', text: 'End-to-end platforms, from problem framing to a structured build plan and delivery.' },
  { id: 'custom', title: 'Custom software', icon: 'Code2', accent: '#315FEA', text: 'Tools shaped around how your team works, replacing spreadsheets and manual steps.' },
]
// accent = the pillar colour already used in the hero diagram; verb = what the pillar does (hero sentence)
export type Branch = { id: string; title: string; text: string; cta: string; to: string; external: boolean; image?: string; tone: string; icon: string; short: string; accent: string; verb: string }
export const branches: Branch[] = [
  { id: 'agency', title: 'TEKMEN Agency', cta: 'Explore Agency', to: LINKS.agency, external: true, image: '/img/site/card-agency.webp', tone: 'from-[#2a3350] to-[#161b2e]', icon: 'Palette', short: 'Agency', accent: '#315FEA', verb: 'create',
    text: 'Helping businesses build stronger digital identities through creative design, digital communication, and online presence.' },
  { id: 'innovation', title: 'TEKMEN Innovation Solutions', cta: 'Discover Innovation', to: LINKS.innovation, external: true, image: '/img/site/card-innovation.webp', tone: 'from-navy to-ink', icon: 'Cpu', short: 'Innovation', accent: '#5CD6F2', verb: 'build',
    text: 'Turning real-world problems into powerful digital products, intelligent systems, and innovative technology solutions.' },
  { id: 'team', title: 'TEKMEN Team', cta: 'Meet the Team', to: '/team', external: false, image: '/img/site/card-team.webp', tone: 'from-violet to-[#5636c4]', icon: 'Trophy', short: 'Team', accent: '#7654E8', verb: 'compete',
    text: 'A team of ambitious innovators representing TEKMEN in hackathons, technology competitions, and innovation challenges.' },
  { id: 'community', title: 'TEKMEN Community', cta: 'Join the Community', to: '/community', external: false, image: '/img/site/card-community.webp', tone: 'from-[#2a3350] to-[#161b2e]', icon: 'Users', short: 'Community', accent: '#8aa4ff', verb: 'learn',
    text: 'A growing community of technology enthusiasts learning, collaborating, building projects, and creating opportunities together.' },
]
