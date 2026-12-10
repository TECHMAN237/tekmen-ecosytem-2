import type { ReactNode } from 'react'
import { Send, MessageCircle, Loader2, AlertCircle, CheckCircle2, Copy } from 'lucide-react'
import { requestsEnabled } from '../lib/requests'

/** The two ways to send a form: straight to the TEKMEN Revolution team (stored in the backend, answered from
 *  the dashboard) or as a ready-written WhatsApp message. The backend button is the form's submit button. */
export function SendChoice({ busy, error, onWhatsApp, backendLabel = 'Send to TEKMEN', whatsappLabel = 'Send via WhatsApp', extra, dark = false }: {
  busy: boolean; error?: string; onWhatsApp: () => void; backendLabel?: string; whatsappLabel?: string; extra?: ReactNode; dark?: boolean
}) {
  return <div>
    <div className="flex flex-col gap-3 sm:flex-row">
      {requestsEnabled && <button type="submit" disabled={busy} aria-busy={busy}
        className="cta-ring press shine inline-flex flex-1 items-center justify-center gap-2 rounded-full grad-btn px-6 py-4 text-sm font-bold text-white shadow-lg shadow-royal/30 disabled:cursor-wait disabled:opacity-70">
        {busy ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}{busy ? 'Sending…' : backendLabel}
      </button>}
      <button type={requestsEnabled ? 'button' : 'submit'} onClick={requestsEnabled ? onWhatsApp : undefined} disabled={busy}
        className={`press inline-flex flex-1 items-center justify-center gap-2 rounded-full border px-6 py-4 text-sm font-bold transition disabled:opacity-60 ${requestsEnabled
          ? dark ? 'border-white/25 text-white hover:bg-white/10' : 'border-navy/15 bg-white text-navy hover:border-navy hover:bg-navy hover:text-white'
          : 'grad-btn border-transparent text-white shadow-lg shadow-royal/30'}`}>
        <MessageCircle size={17} />{whatsappLabel}
      </button>
    </div>
    {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
    <p className={`mt-3 text-xs leading-relaxed ${dark ? 'text-white/55' : 'text-slate-500'}`}>
      {requestsEnabled ? <><strong className={dark ? 'text-white/80' : 'text-navy'}>{backendLabel}</strong>: your request goes straight to the TEKMEN Revolution team, who reply by email or WhatsApp. <strong className={dark ? 'text-white/80' : 'text-navy'}>WhatsApp</strong>: opens WhatsApp with your message ready; nothing is sent until you press send there.</>
        : <>WhatsApp opens with your message ready; nothing is sent until you press send there.</>}
      {extra}
    </p>
  </div>
}

/** Confirmation after a request was stored, with its reference. */
export function RequestSent({ reference, title = 'Request received', text, onAgain, againLabel = 'Send another request' }: { reference: string; title?: string; text: ReactNode; onAgain?: () => void; againLabel?: string }) {
  const copy = () => { try { void navigator.clipboard.writeText(reference) } catch { /* clipboard blocked */ } }
  return <div role="status" className="badge-in rounded-3xl border border-royal/15 bg-gradient-to-br from-royal/[0.06] to-violet/[0.08] p-7 text-center sm:p-10">
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl grad-btn text-white shadow-lg shadow-royal/30"><CheckCircle2 size={26} /></span>
    <h3 className="mt-5 text-2xl font-extrabold tracking-[-0.02em] text-navy">{title}</h3>
    <p className="mx-auto mt-2 max-w-md text-slate-600">{text}</p>
    {reference && <button type="button" onClick={copy} title="Copy the reference" className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-mono text-sm font-bold text-navy shadow-sm ring-1 ring-slate-200 hover:ring-royal">
      {reference}<Copy size={14} className="text-slate-400" /></button>}
    {onAgain && <div><button type="button" onClick={onAgain} className="mt-6 text-sm font-semibold text-royal hover:underline">{againLabel}</button></div>}
  </div>
}

/** Invisible to people (and to screen readers); bots fill it, and the backend then stores nothing. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
    <label>Company website<input tabIndex={-1} autoComplete="off" name="company_website" value={value} onChange={e => onChange(e.target.value)} /></label>
  </div>
}
