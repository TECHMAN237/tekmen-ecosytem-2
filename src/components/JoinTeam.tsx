import { useState } from 'react'
import { Mail, Network } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Container, Reveal } from './ui'
import { contact } from '../data/site'
import { requestsEnabled, splitContact, submitRequest } from '../lib/requests'
import { Honeypot, RequestSent, SendChoice } from './SendChoice'

/** Big centered call-to-action to join the TEKMEN Team. */
export function JoinTeamBand() {
  return (
    <section className="relative overflow-hidden bg-night py-28 text-center text-white">
      <div className="dotgrid absolute inset-0" aria-hidden />
      <div className="absolute left-1/4 top-0 h-72 w-72 rounded-full bg-violet/25 blur-3xl" aria-hidden />
      <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-royal/20 blur-3xl" aria-hidden />
      <Container className="relative">
        <Reveal>
          <span className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl grad-btn shadow-lg shadow-royal/30"><Network /></span>
          <h2 className="h-section mx-auto max-w-2xl">Ready to build with us?</h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/70">TEKMEN Team is made of builders who compete, ship and learn together. Tell us who you are and what you can bring.</p>
          <div className="relative mt-10 inline-block">
            <Link to="/team/join" className="press shine relative inline-flex items-center gap-3 rounded-full grad-btn px-10 py-5 text-lg font-extrabold text-white shadow-2xl shadow-royal/40 hover:shadow-royal/60 hover:brightness-110">Join the Team</Link>
          </div>
          <p className="mt-5 text-sm text-white/50">Takes about 2 minutes</p>
        </Reveal>
      </Container>
    </section>
  )
}

const skills = ['Web development', 'Mobile development', 'AI / Data', 'IoT / Hardware', 'UI/UX & Graphic design', 'Video & content', 'Marketing & communication']
const emptyTeam = { name: '', contact: '', skill: '', why: '' }
export function JoinTeamForm() {
  const [f, setF] = useState(emptyTeam); const [err, setErr] = useState<Record<string, string>>({}); const [sent, setSent] = useState<'' | 'wa' | 'mail'>('')
  const [hp, setHp] = useState(''); const [busy, setBusy] = useState(false); const [sendError, setSendError] = useState(''); const [ref, setRef] = useState('')
  const set = (k: string) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }))
  const message = () => `Hello TEKMEN Revolution, I would like to join TEKMEN Revolution Team.\n\nName: ${f.name.trim()}\nContact: ${f.contact.trim()}\nMain skill: ${f.skill}\n\nWhy I want to join:\n${f.why.trim()}`
  const validate = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 2) e.name = 'Please enter your full name.'
    const c = f.contact.trim()
    if (c.includes('@') ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) : !/^\+?\d{8,15}$/.test(c.replace(/[\s().-]/g, ''))) e.contact = 'Add a valid email or WhatsApp number so we can reply.'
    if (!f.skill) e.skill = 'Choose your main skill.'
    if (f.why.trim().length < 20) e.why = 'Tell us a little more (at least 20 characters).'
    setErr(e); return Object.keys(e).length === 0
  }
  const viaBackend = async (ev: React.FormEvent) => {
    ev.preventDefault(); setSendError('')
    if (!requestsEnabled) return viaWhatsApp()
    if (!validate() || busy) return
    setBusy(true)
    try { setRef(await submitRequest('team', { full_name: f.name.trim(), ...splitContact(f.contact), topic: f.skill, message: f.why.trim(), company_website: hp })) }
    catch (e) { setSendError((e as Error).message) } finally { setBusy(false) }
  }
  const viaWhatsApp = () => { if (!validate()) return; setSent('wa'); window.open(`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message())}`, '_blank', 'noopener') }
  const viaEmail = () => { if (!validate()) return; setSent('mail'); window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent('Join TEKMEN Revolution Team')}&body=${encodeURIComponent(message())}` }
  const field = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-royal focus:ring-2 focus:ring-royal/20'
  const E = ({ k }: { k: string }) => err[k] ? <p role="alert" className="mt-1 text-xs font-medium text-red-600">{err[k]}</p> : null
  if (ref) return <div className="mx-auto max-w-2xl"><RequestSent reference={ref} title="Application received"
    text={<>Thank you, {f.name.trim().split(' ')[0]}. Your application is with TEKMEN Revolution Team; we will reply on {f.contact.includes('@') ? 'your email' : 'WhatsApp'}. Keep this reference.</>}
    onAgain={() => { setRef(''); setF(emptyTeam) }} againLabel="Send another application" /></div>
  return (
    <form onSubmit={viaBackend} noValidate className="relative mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <Honeypot value={hp} onChange={setHp} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-semibold text-navy">Full name *<input className={field} value={f.name} onChange={set('name')} autoComplete="name" /><E k="name" /></label>
        <label className="text-sm font-semibold text-navy">Email or WhatsApp *<input className={field} value={f.contact} onChange={set('contact')} /><E k="contact" /></label>
        <label className="text-sm font-semibold text-navy sm:col-span-2">Main skill *<select className={field} value={f.skill} onChange={set('skill')}><option value="">Select…</option>{skills.map(s => <option key={s}>{s}</option>)}</select><E k="skill" /></label>
        <label className="text-sm font-semibold text-navy sm:col-span-2">Why do you want to join? *<textarea rows={4} maxLength={600} className={field} value={f.why} onChange={set('why')} /><E k="why" /></label>
      </div>
      <div className="mt-6">
        <SendChoice busy={busy} error={sendError} onWhatsApp={viaWhatsApp} backendLabel="Send my application" whatsappLabel="Send via WhatsApp"
          extra={<> You can also <button type="button" onClick={viaEmail} className="inline-flex items-center gap-1 font-semibold text-royal hover:underline"><Mail size={12} />send it by email</button>.</>} />
      </div>
      {sent && <p role="status" className="mt-3 rounded-xl bg-royal/5 p-3 text-sm font-medium text-navy">{sent === 'wa' ? 'WhatsApp opened with your application: press send there to finish.' : 'Your email app opened with your application: press send there to finish.'}</p>}
    </form>
  )
}
