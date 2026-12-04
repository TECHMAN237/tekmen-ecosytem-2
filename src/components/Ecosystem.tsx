import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { branches, type Branch } from '../data/site'
import { Container, Reveal, SectionHead, icons, stagger } from './ui'

export function BranchCard({ b }: { b: Branch }) {
  const Icon = icons[b.icon]
  const body = (
    <>
      <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${b.tone}`}>
        {b.image && <img src={b.image} alt="" loading="lazy" decoding="async" className="card-media absolute inset-0 h-full w-full object-cover object-top" />}
        <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-night/10 to-transparent" />
        <span className="absolute inset-x-0 top-0 h-1" style={{ background: b.accent }} aria-hidden />
        <span className="absolute bottom-4 left-4 grid h-11 w-11 place-items-center rounded-xl bg-night/85 text-white ring-1 ring-white/15 backdrop-blur" style={{ boxShadow: `inset 0 0 0 1.5px ${b.accent}` }}><Icon size={20} /></span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-lg font-bold leading-snug text-navy lg:min-h-[2lh]">{b.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{b.text}</p>
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-royal">{b.cta}<ArrowUpRight size={16} className="card-arrow" /></span>
      </div>
    </>
  )
  const cls = 'card card-lift group flex h-full flex-col overflow-hidden rounded-2xl'
  return b.external ? <a href={b.to} className={cls}>{body}</a> : <Link to={b.to} className={cls}>{body}</Link>
}

export default function Ecosystem() {
  return (
    <section className="bg-mist py-24 sm:py-28">
      <Container>
        <SectionHead eyebrow="The ecosystem" title="More Than a Company. A Complete Technology Ecosystem." text="TEKMEN Revolution combines four complementary branches — creative services, product innovation, competitive talent and a learning community." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {branches.map((b, i) => <Reveal key={b.id} delay={stagger(i)} className="h-full"><BranchCard b={b} /></Reveal>)}
        </div>
      </Container>
    </section>
  )
}
