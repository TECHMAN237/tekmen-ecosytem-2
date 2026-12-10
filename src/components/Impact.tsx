import { Container, Reveal, SectionHead, Cta, Marquee, stagger } from './ui'
import { experiences } from '../data/team'
import { usePublishedProjects } from '../lib/usePortfolio'
import { CARD_TYPES } from '../lib/portfolio'
import { ProjectCard, CardSkeleton } from './PortfolioParts'

// Each activity belongs to a pillar; the dot uses that pillar's colour.
const activities = [
  { t: 'Technology projects', d: 'Web, mobile, AI and IoT products built for real needs.', img: '/img/real/raydar10.jpg', accent: '#5CD6F2' },
  { t: 'Hackathons & challenges', d: 'The team competes and submits to innovation challenges.', img: '/img/real/asw.jpg', accent: '#7654E8' },
  { t: 'Digital products', d: 'Platforms and apps shipped for clients and students.', img: '/img/real/website.jpg', accent: '#315FEA' },
]
export function Impact() {
  return (
    <section className="bg-white py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow="Impact & activities" title="What We Do, Together." text="Real work across projects, challenges and products." />
        <div className="grid gap-6 md:grid-cols-3">
          {activities.map((a, i) => (
            <Reveal key={a.t} delay={stagger(i)} className="h-full">
              {/* Text sits below the image: the posters are busy, so overlaid text was unreadable. */}
              <article className="card card-lift group flex h-full flex-col overflow-hidden rounded-2xl">
                <div className="aspect-[4/3] overflow-hidden bg-mist"><img src={a.img} alt="" loading="lazy" decoding="async" className="card-media h-full w-full object-cover object-top" /></div>
                <div className="flex flex-1 items-start gap-3 p-6">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: a.accent }} aria-hidden />
                  <div><h3 className="text-lg font-bold text-navy">{a.t}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{a.d}</p></div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
/** Published projects from the dashboard (all divisions, featured first). Falls back to the original static list. */
export function ProjectGallery({ limit }: { limit?: number }) {
  const { items, status, source } = usePublishedProjects({ pageSize: limit ?? 6, types: CARD_TYPES })
  const list = limit ? items.slice(0, limit) : items
  return (
    <section className="bg-mist py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow="Featured projects" title="Selected Projects & Experiences" text="Real work from across the TEKMEN ecosystem." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {status === 'loading'
            ? Array.from({ length: limit ?? 3 }, (_, i) => <CardSkeleton key={i} />)
            : list.map((p, i) => (
              <Reveal key={p.id} delay={stagger(i % 3)} className="h-full">
                <ProjectCard p={p} source={source} showDivision={source === 'live'} />
              </Reveal>
            ))}
        </div>
        <div className="mt-10"><Cta to="/portfolio" variant="dark">View the full portfolio</Cta></div>
      </Container>
    </section>
  )
}
export function TeamExperiences() {
  const [big, ...rest] = experiences
  const card = (e: typeof big, tall = false) => (
    <div className={`card-lift group relative h-full overflow-hidden rounded-2xl ${tall ? 'min-h-[24rem]' : 'min-h-[11rem]'}`}>
      {e.image ? <img src={e.image} alt="" loading="lazy" decoding="async" className={`card-media absolute inset-0 h-full w-full object-cover ${tall ? "object-left-top" : "object-top"}`} /> : <div className="absolute inset-0 bg-gradient-to-br from-[#2a3350] to-[#12172b]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/10" />
      <div className="relative flex h-full flex-col justify-end p-6 text-white">
        <span className="mb-2.5 w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">{e.category}</span>
        <h3 className="text-lg font-bold">{e.title}</h3><p className="mt-1 text-xs font-medium text-cyan-hi">{e.status}{e.placeholder ? ' — replace with verified content' : ''}</p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">{e.text}</p>
      </div>
    </div>
  )
  return (
    <section className="bg-white py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow="Team experiences" title="The Team, Through Its Work" text="Hackathons, competitions, technology events, innovation challenges, projects and achievements. Only verified entries are shown; placeholders are marked." />
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal className="h-full">{card(big, true)}</Reveal>
          <div className="grid gap-5">{rest.map((e, i) => <Reveal key={e.id} delay={stagger(i + 1)}>{card(e)}</Reveal>)}</div>
        </div>
        <div className="mt-10"><Cta to="/portfolio/team" variant="dark">See all projects</Cta></div>
      </Container>
    </section>
  )
}

const posters = ['flyer-service', 'website', 'video', 'jeunesse', 'nationale', 'festival', 'pub', 'raydar13', 'foumban', 'xmas', 'raydar16', 'recruit']
export function PosterMarquee() {
  return (
    <section className="overflow-hidden bg-night py-24 text-white sm:py-28">
      <Container><SectionHead dark eyebrow="TEKMEN Agency" title="Real creations, made for real clients." text="Posters, flyers and campaign visuals from the Agency's portfolio." /></Container>
      <Marquee>{posters.map(n => <img key={n} src={`/img/real/${n}.jpg`} alt="" loading="lazy" decoding="async" className="h-64 w-auto rounded-xl object-cover shadow-xl shadow-black/40 transition-transform duration-300 hover:-translate-y-2 sm:h-72" />)}</Marquee>
      <Marquee reverse className="mt-4">{[...posters].reverse().map(n => <img key={n} src={`/img/real/${n}.jpg`} alt="" loading="lazy" decoding="async" className="h-44 w-auto rounded-xl object-cover opacity-75 transition-opacity duration-300 hover:opacity-100 sm:h-52" />)}</Marquee>
    </section>
  )
}
export function TechMarquee() {
  const { items } = usePublishedProjects({ pageSize: 30, types: CARD_TYPES })
  const techs = Array.from(new Set(items.flatMap(p => p.technologies.map(t => t.name))))
  if (!techs.length) return <div className="h-[66px] border-y border-slate-200 bg-mist" aria-hidden />
  return <div className="border-y border-slate-200 bg-mist py-5"><Marquee>{techs.map(t => <span key={t} className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600">{t}</span>)}</Marquee></div>
}
