import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, Download, Clock, AlertCircle, MessageCircle } from 'lucide-react'
import { domains, benefits, futureBadges } from '../data/community'
import { contact } from '../data/site'
import { requestsEnabled, submitRequest } from '../lib/requests'
import { Container, Reveal, SectionHead, icons, stagger } from './ui'
import { Honeypot, SendChoice } from './SendChoice'

export function CommunityDomains() {
  return (
    <section className="bg-mist py-24 sm:py-28"><Container>
      {/* New domains are added in src/data/community.ts */}
      <SectionHead eyebrow="Domains" title="Find Your Technology Domain" text="Pick the field you want to grow in." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {domains.map((d, i) => { const Icon = icons[d.icon]; return (
          <Reveal key={d.id} delay={stagger(i % 4)} className="h-full"><div className="card card-lift group flex h-full gap-4 rounded-2xl p-5 sm:block sm:p-6">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl grad-btn text-white shadow-md shadow-royal/25"><Icon size={20} /></div><div>
            <h3 className="font-bold text-navy sm:mt-5">{d.title}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:mt-2">{d.text}</p>
            {d.link && <a href={d.link} className="mt-3 inline-block text-sm font-semibold text-royal">Open group →</a>}
          </div></div></Reveal>) })}
      </div>
    </Container></section>
  )
}
export function CommunityBenefits() {
  return (
    <section className="bg-white py-24 sm:py-28"><Container>
      <SectionHead eyebrow="Why join" title="Why Join TEKMEN Community?" text="What works today is marked Available. Everything else is a planned initiative, not an existing activity." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map(b => (
          <div key={b.title} className={`rounded-2xl border p-5 ${b.status === 'available' ? 'border-royal/30 bg-royal/5' : 'border-slate-200'}`}>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${b.status === 'available' ? 'bg-royal text-white' : 'bg-slate-100 text-slate-500'}`}>
              {b.status === 'available' ? <CheckCircle2 size={12} /> : <Clock size={12} />}{b.status === 'available' ? 'Available' : 'Planned'}</span>
            <h3 className="mt-3 font-bold text-navy">{b.title}</h3><p className="mt-1 text-sm text-slate-600">{b.text}</p>
          </div>))}
      </div>
    </Container></section>
  )
}

/* ---------- Registration + badge (static: stored in this browser only) ---------- */
type Reg = { id: string; name: string; email: string; whatsapp: string; domain: string; level: string; interests: string[]; motivation: string; createdAt: string }
const KEY = 'tekmen.community.registrations'
const levels = ['Beginner', 'Intermediate', 'Advanced', 'Professional']
const genId = () => { const a = new Uint8Array(5); crypto.getRandomValues(a); return 'TKM-' + Array.from(a, n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('') }

/** The registration, written as a WhatsApp message to TEKMEN Revolution (official number in src/data/site.ts). */
const joinMessage = (r: Reg) => [
  "Hello TEKMEN Revolution Community! I'd like to join the community.",
  '',
  `Name: ${r.name}`,
  `Email: ${r.email}`,
  r.whatsapp ? `WhatsApp: ${r.whatsapp}` : null,
  `Main domain: ${r.domain}`,
  `Level: ${r.level}`,
  r.interests.length ? `Interests: ${r.interests.join(', ')}` : null,
  r.motivation ? `Motivation: ${r.motivation}` : null,
  `Member ID: ${r.id}`,
].filter(l => l !== null).join('\n')
const joinHref = (r: Reg) => `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(joinMessage(r))}`
/** WhatsApp in a new tab, so the badge stays on this page; if the browser blocks the tab, go there directly. */
const openWhatsApp = (url: string) => { const w = window.open(url, '_blank'); if (w) w.opener = null; else window.location.href = url }

export function MembershipBadge({ reg }: { reg: Reg }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext('2d'); if (!g) return
    const W = 1080, H = 1350; c.width = W; c.height = H
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0B1533'); bg.addColorStop(1, '#25308f')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    const glow = g.createRadialGradient(W * .85, H * .1, 10, W * .85, H * .1, 600); glow.addColorStop(0, 'rgba(118,84,232,.55)'); glow.addColorStop(1, 'rgba(118,84,232,0)')
    g.fillStyle = glow; g.fillRect(0, 0, W, H)
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(70, 70, W - 140, H - 140, 48); g.globalAlpha = .06; g.fill(); g.globalAlpha = 1
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.stroke()
    const draw = (img?: HTMLImageElement) => {
      if (img) { g.save(); g.beginPath(); g.arc(W / 2, 330, 120, 0, Math.PI * 2); g.clip(); g.drawImage(img, W / 2 - 120, 210, 240, 240); g.restore() }
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 54px Manrope, Arial'; g.fillText('TEKMEN REVOLUTION', W / 2, 560)
      g.fillStyle = '#5CD6F2'; g.font = '700 30px Manrope, Arial'; g.fillText('COMMUNITY MEMBER', W / 2, 620)
      g.fillStyle = '#fff'; let size = 84; g.font = `800 ${size}px Manrope, Arial`
      while (g.measureText(reg.name).width > W - 240 && size > 36) { size -= 4; g.font = `800 ${size}px Manrope, Arial` }
      g.fillText(reg.name, W / 2, 800)
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 34px Manrope, Arial'; g.fillText(reg.domain, W / 2, 870)
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(W / 2 - 230, 960, 460, 90, 45); g.fill()
      g.fillStyle = '#fff'; g.font = '800 40px ui-monospace, monospace'; g.fillText(reg.id, W / 2, 1020)
      g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 26px Manrope, Arial'; g.fillText('Joined ' + new Date(reg.createdAt).toLocaleDateString('en-GB'), W / 2, 1140)
      g.fillText('One Techman became many.', W / 2, 1190)
    }
    const img = new Image(); img.onload = () => draw(img); img.onerror = () => draw(); img.src = '/img/logo.png'
  }, [reg])
  const download = () => { const a = document.createElement('a'); a.download = `tekmen-badge-${reg.id}.png`; a.href = ref.current!.toDataURL('image/png'); a.click() }
  return (
    <div className="badge-in mx-auto w-full max-w-xs">
      <canvas ref={ref} className="h-auto w-full rounded-3xl shadow-2xl" aria-label={`TEKMEN Community badge for ${reg.name}`} />
      <button onClick={download} className="press mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full grad-btn px-6 py-3 text-sm font-semibold text-white"><Download size={16} />Get My Badge</button>
    </div>
  )
}

export function CommunityRegistration() {
  const [form, setForm] = useState({ name: '', email: '', whatsapp: '', domain: '', level: '', motivation: '' })
  const [interests, setInterests] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [reg, setReg] = useState<Reg | null>(null)
  const [storageError, setStorageError] = useState('')
  const [via, setVia] = useState<'backend' | 'wa'>('backend')
  const [hp, setHp] = useState(''); const [busy, setBusy] = useState(false); const [sendError, setSendError] = useState('')
  const set = (k: string) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }))
  const validate = () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 2) e.name = 'Please enter your full name (at least 2 characters).'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Please enter a valid email address.'
    // count the digits, not the spaces: "+237 6 99 00 11 22" is valid (8 to 15 digits, the international maximum)
    if (form.whatsapp.trim() && !/^\+?\d{8,15}$/.test(form.whatsapp.trim().replace(/[\s().-]/g, ''))) e.whatsapp = 'Enter a phone number, e.g. +237 6XX XXX XXX.'
    if (!form.domain) e.domain = 'Choose your main technology domain.'
    if (!form.level) e.level = 'Choose your experience level.'
    return e
  }
  const build = (): Reg => ({ id: genId(), name: form.name.trim(), email: form.email.trim(), whatsapp: form.whatsapp.trim(), domain: form.domain, level: form.level, interests, motivation: form.motivation.trim(), createdAt: new Date().toISOString() })
  const keep = (r: Reg) => {
    try { const all: Reg[] = JSON.parse(localStorage.getItem(KEY) || '[]'); all.push(r); localStorage.setItem(KEY, JSON.stringify(all)) }
    catch { setStorageError('Your browser blocked local storage: your badge is shown below but will not be kept on this device.') }
    setReg(r)
  }
  /** Option 1: the registration goes straight to the TEKMEN Revolution backend (the form's submit button). */
  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); setSendError('')
    if (!requestsEnabled) return joinViaWhatsApp()
    const e = validate(); setErrors(e); setStorageError(''); if (Object.keys(e).length || busy) return
    const r = build()
    setBusy(true)
    try {
      const ref = await submitRequest('community', { full_name: r.name, email: r.email, phone: r.whatsapp || undefined, topic: r.domain, level: r.level, interests: r.interests, message: r.motivation, member_id: r.id, company_website: hp })
      setVia('backend'); keep({ ...r, id: ref || r.id })
    } catch (err) { setSendError((err as Error).message) } finally { setBusy(false) }
  }
  /** Option 2: WhatsApp opens with the registration written out; the visitor presses send there. */
  const joinViaWhatsApp = () => {
    const e = validate(); setErrors(e); setStorageError(''); setSendError(''); if (Object.keys(e).length) return
    const r = build()
    // WhatsApp first, straight from the click: anything awaited before it would let browsers block the new tab
    openWhatsApp(joinHref(r))
    setVia('wa'); keep(r)
  }
  const field = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-navy outline-none transition focus:border-royal focus:ring-2 focus:ring-royal/20'
  const Err = ({ k }: { k: string }) => errors[k] ? <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600"><AlertCircle size={12} />{errors[k]}</p> : null
  return (
    <section id="join" className="scroll-mt-20 bg-white py-20"><Container>
      <SectionHead eyebrow="Join" title="Become a Member" text="Register below and get your digital TEKMEN Revolution Community badge. Send your registration straight to the team, or through WhatsApp." />
      <div className="mb-8 rounded-2xl border border-royal/20 bg-royal/5 p-4 text-sm text-navy">
        <strong>Two ways to join:</strong> {requestsEnabled ? <><em>Send my registration</em> delivers it directly to the TEKMEN Revolution team, or </> : null}<em>Join via WhatsApp</em> opens WhatsApp with your registration already written to TEKMEN Revolution ({contact.whatsappDisplay}); press <strong>send</strong> there to complete it.
      </div>
      {reg ? (
        <div className="relative grid items-center gap-10 overflow-hidden rounded-3xl bg-mist p-8 md:grid-cols-2">
          <div className="confetti pointer-events-none absolute inset-0" aria-hidden>{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#315FEA', '#7654E8', '#5CD6F2', '#f5b942'][i % 4], animationDelay: `${(i % 7) * 0.12}s`, animationDuration: `${1.8 + (i % 5) * 0.25}s` }} />)}</div>
          <div>
            {via === 'backend'
              ? <p role="status" className="flex items-center gap-2 font-bold text-royal"><CheckCircle2 />Registration received by TEKMEN Revolution</p>
              : <p role="status" className="flex items-center gap-2 font-bold text-royal"><MessageCircle />Last step: press send in WhatsApp</p>}
            <h3 className="mt-3 text-2xl font-extrabold text-navy">Welcome, {reg.name.split(' ')[0]}.</h3>
            <p className="mt-2 text-slate-600">{via === 'backend'
              ? <>Your registration is with the TEKMEN Revolution Community team, who will contact you by email{reg.whatsapp ? ' or WhatsApp' : ''}. Your badge is ready: Member ID <strong className="font-mono">{reg.id}</strong>.</>
              : <>WhatsApp opened with your registration. Send the message to finish joining TEKMEN Revolution Community. Your badge is ready: Member ID <strong className="font-mono">{reg.id}</strong>.</>}</p>
            {storageError && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{storageError}</p>}
            {via === 'wa' && <a href={joinHref(reg)} target="_blank" rel="noreferrer" className="press mt-5 inline-flex items-center gap-2 rounded-full grad-btn px-6 py-3 text-sm font-bold text-white shadow-lg shadow-royal/30"><MessageCircle size={17} />WhatsApp did not open? Open it</a>}
            <div><button onClick={() => { setReg(null); setForm({ name: '', email: '', whatsapp: '', domain: '', level: '', motivation: '' }); setInterests([]) }} className="mt-5 text-sm font-semibold text-royal hover:underline">Register another member</button></div>
          </div>
          <MembershipBadge reg={reg} />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="relative grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 sm:p-8">
          <Honeypot value={hp} onChange={setHp} />
          <label className="text-sm font-semibold text-navy">Full name *<input className={field} value={form.name} onChange={set('name')} autoComplete="name" /><Err k="name" /></label>
          <label className="text-sm font-semibold text-navy">Email address *<input type="email" className={field} value={form.email} onChange={set('email')} autoComplete="email" /><Err k="email" /></label>
          <label className="text-sm font-semibold text-navy">WhatsApp number <span className="font-normal text-slate-400">(optional)</span><input className={field} value={form.whatsapp} onChange={set('whatsapp')} inputMode="tel" /><Err k="whatsapp" /></label>
          <label className="text-sm font-semibold text-navy">Main technology domain *<select className={field} value={form.domain} onChange={set('domain')}><option value="">Select…</option>{domains.map(d => <option key={d.id}>{d.title}</option>)}</select><Err k="domain" /></label>
          <label className="text-sm font-semibold text-navy">Experience level *<select className={field} value={form.level} onChange={set('level')}><option value="">Select…</option>{levels.map(l => <option key={l}>{l}</option>)}</select><Err k="level" /></label>
          <fieldset className="sm:col-span-2"><legend className="text-sm font-semibold text-navy">Areas of interest</legend>
            <div className="mt-2 flex flex-wrap gap-2">{domains.map(d => { const on = interests.includes(d.title); return (
              <button type="button" key={d.id} aria-pressed={on} onClick={() => setInterests(i => on ? i.filter(x => x !== d.title) : [...i, d.title])} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${on ? 'border-royal bg-royal text-white' : 'border-slate-300 text-slate-600 hover:border-royal'}`}>{d.title}</button>) })}</div></fieldset>
          <label className="text-sm font-semibold text-navy sm:col-span-2">Short motivation <span className="font-normal text-slate-400">(optional)</span><textarea rows={3} maxLength={400} className={field} value={form.motivation} onChange={set('motivation')} /></label>
          <div className="sm:col-span-2">
            <SendChoice busy={busy} error={sendError} onWhatsApp={joinViaWhatsApp} backendLabel="Send my registration" whatsappLabel="Join via WhatsApp"
              extra={<> Privacy: your details are only shared with TEKMEN Revolution and are never shown publicly.</>} />
          </div>
        </form>
      )}
      <div className="mt-10 rounded-2xl bg-mist p-6"><h3 className="font-bold text-navy">Coming later: badge categories</h3><p className="mt-1 text-sm text-slate-600">Not issued yet — they need a real verification process first.</p>
        <div className="mt-3 flex flex-wrap gap-2">{futureBadges.map(b => <span key={b} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-500">{b}</span>)}</div></div>
    </Container></section>
  )
}
