import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { CheckCircle2, AlertTriangle, Info, X, Loader2 } from 'lucide-react'

// --------------------------------------------------------------------- buttons ----
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle'
const btn: Record<BtnVariant, string> = {
  primary: 'grad-btn text-white shadow-sm shadow-royal/30 hover:brightness-110',
  secondary: 'border border-slate-200 bg-white text-navy hover:border-slate-300 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-navy',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  subtle: 'bg-royal/10 text-royal hover:bg-royal/15',
}
export function Button({ variant = 'secondary', size = 'md', loading, icon, children, className = '', disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md'; loading?: boolean; icon?: ReactNode }) {
  return <button type="button" {...rest} disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 disabled:opacity-55 ${size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'} ${btn[variant]} ${className}`}>
    {loading ? <Loader2 size={size === 'sm' ? 14 : 16} className="animate-spin" /> : icon}{children}
  </button>
}

// ---------------------------------------------------------------------- fields ----
const fieldCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy outline-none transition placeholder:text-slate-400 focus:border-royal focus:ring-4 focus:ring-royal/10 disabled:bg-slate-50'
export function Field({ label, hint, error, children, counter, optional, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; counter?: [number, number]; optional?: boolean; htmlFor?: string }) {
  return <div>
    <div className="mb-1.5 flex items-end justify-between gap-2">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-navy">{label}{optional && <span className="ml-1.5 text-xs font-normal text-slate-400">optional</span>}</label>
      {counter && <span className={`text-xs tabular-nums ${counter[0] > counter[1] ? 'font-semibold text-red-600' : 'text-slate-400'}`}>{counter[0]}/{counter[1]}</span>}
    </div>
    {children}
    {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
  </div>
}
export const Input = ({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${fieldCls} ${className}`} />
export const Textarea = ({ className = '', ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${fieldCls} min-h-[96px] resize-y leading-relaxed ${className}`} />
export const Select = ({ className = '', ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${fieldCls} ${className}`} />

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId()
  return <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
    <span className="relative mt-0.5 inline-flex shrink-0">
      <input id={id} type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-royal peer-focus-visible:ring-4 peer-focus-visible:ring-royal/20" />
      <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
    </span>
    <span><span className="block text-sm font-semibold text-navy">{label}</span>{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span>
  </label>
}

/** Comma/Enter separated tag input (technologies, features). */
export function TagInput({ value, onChange, placeholder, max = 40 }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number }) {
  const [text, setText] = useState('')
  const add = (raw: string) => {
    const items = raw.split(/[,\n]/).map(s => s.trim()).filter(Boolean)
    const next = [...value]; for (const i of items) if (!next.some(v => v.toLowerCase() === i.toLowerCase()) && next.length < max) next.push(i.slice(0, 60))
    onChange(next); setText('')
  }
  return <div className={`${fieldCls} flex flex-wrap items-center gap-1.5 !py-2`}>
    {value.map(v => <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-royal/10 px-2 py-1 text-xs font-semibold text-royal">{v}
      <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter(x => x !== v))} className="rounded hover:bg-royal/20"><X size={12} /></button></span>)}
    <input value={text} onChange={e => setText(e.target.value)} placeholder={value.length ? '' : placeholder}
      onKeyDown={e => { if ((e.key === 'Enter' || e.key === ',') && text.trim()) { e.preventDefault(); add(text) } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)) }}
      onBlur={() => text.trim() && add(text)} onPaste={e => { const t = e.clipboardData.getData('text'); if (/[,\n]/.test(t)) { e.preventDefault(); add(t) } }}
      className="min-w-[8rem] flex-1 bg-transparent py-0.5 text-sm outline-none" />
  </div>
}

// ---------------------------------------------------------------- surfaces ----
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,26,57,0.04)] ${className}`}>{children}</div>

export function StatusBadge({ status }: { status: string }) {
  const m: Record<string, string> = { published: 'bg-royal/10 text-royal ring-royal/20', draft: 'bg-amber-50 text-amber-700 ring-amber-600/15', archived: 'bg-slate-100 text-slate-600 ring-slate-500/15' }
  const label: Record<string, string> = { published: 'Live', draft: 'Draft', archived: 'Archived' }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${m[status] ?? m.archived}`}><span className={`h-1.5 w-1.5 rounded-full bg-current ${status === 'published' ? 'animate-pulse' : ''}`} />{label[status] ?? status}</span>
}

/** Single-choice pills (visual type, status, result…). Clicking the active pill clears it when `clearable`. */
export function Chips<T extends string>({ options, value, onChange, clearable = true, label }: { options: { value: T; label: string; hint?: string }[]; value: T | '' | null; onChange: (v: T | '') => void; clearable?: boolean; label: string }) {
  return <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
    {options.map(o => { const on = value === o.value; return <button key={o.value} type="button" role="radio" aria-checked={on} title={o.hint}
      onClick={() => onChange(on && clearable ? '' : o.value)}
      className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-[0.97] ${on ? 'bg-navy text-white shadow-md shadow-navy/20' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-navy hover:ring-slate-300'}`}>{o.label}</button> })}
  </div>
}

/** Panel sliding in from the right, for quick edits without leaving a list. */
export function Drawer({ open, onClose, title, subtitle, children, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return <div className="fade-in fixed inset-0 z-[55] flex justify-end bg-navy/35 backdrop-blur-[2px]" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div role="dialog" aria-modal="true" aria-label={title} className="drawer-in flex h-full w-full max-w-2xl flex-col bg-[#F6F7FB] shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
        <div className="min-w-0"><h2 className="truncate text-lg font-extrabold text-navy">{title}</h2>{subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}</div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      {footer && <div className="border-t border-slate-200 bg-white px-5 py-3">{footer}</div>}
    </div>
  </div>
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-14 text-center">
    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-royal/10 to-violet/10 text-royal">{icon}</div>
    <p className="mt-4 font-bold text-navy">{title}</p>{text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
}
export const Spinner = ({ label = 'Loading…' }: { label?: string }) => <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status"><Loader2 size={18} className="animate-spin text-royal" />{label}</div>
export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} aria-hidden />

export function Alert({ tone = 'info', children, className = '' }: { tone?: 'info' | 'warn' | 'error' | 'success'; children: ReactNode; className?: string }) {
  const t = { info: ['bg-royal/5 text-navy ring-royal/15', Info], warn: ['bg-amber-50 text-amber-900 ring-amber-500/20', AlertTriangle], error: ['bg-red-50 text-red-800 ring-red-500/20', AlertTriangle], success: ['bg-emerald-50 text-emerald-800 ring-emerald-500/20', CheckCircle2] } as const
  const [cls, Icon] = t[tone]
  return <div role={tone === 'error' ? 'alert' : undefined} className={`flex gap-2.5 rounded-xl p-3.5 text-sm ring-1 ring-inset ${cls} ${className}`}><Icon size={17} className="mt-0.5 shrink-0" /><div className="min-w-0 flex-1">{children}</div></div>
}

// ------------------------------------------------------------------- modal ----
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden'
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,button,textarea,select')?.focus(), 30)
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return <div className="fade-in fixed inset-0 z-[60] flex items-end justify-center bg-navy/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`modal-in flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}>
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-navy">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>
      <div className="overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{footer}</div>}
    </div>
  </div>
}

type ConfirmOpts = { title: string; body: ReactNode; confirm?: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

// ------------------------------------------------------------------- toasts ----
type Toast = { id: number; tone: 'success' | 'error' | 'info'; text: string }
const ToastCtx = createContext<(tone: Toast['tone'], text: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((tone: Toast['tone'], text: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t.slice(-3), { id, tone, text }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), tone === 'error' ? 7000 : 4000)
  }, [])
  const [confirm, setConfirm] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>(resolve => setConfirm({ ...o, resolve })), [])
  const close = (v: boolean) => { confirm?.resolve(v); setConfirm(null) }
  return <ToastCtx.Provider value={push}><ConfirmCtx.Provider value={ask}>
    {children}
    <Modal open={!!confirm} onClose={() => close(false)} title={confirm?.title ?? ''}
      footer={<><Button onClick={() => close(false)}>Cancel</Button><Button variant={confirm?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{confirm?.confirm ?? 'Confirm'}</Button></>}>
      <div className="text-sm text-slate-600">{confirm?.body}</div>
    </Modal>
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      {toasts.map(t => <div key={t.id} className="pop pointer-events-auto flex items-start gap-2.5 rounded-xl bg-navy px-4 py-3 text-sm text-white shadow-xl">
        {t.tone === 'success' ? <CheckCircle2 size={18} className="shrink-0 text-emerald-400" /> : t.tone === 'error' ? <AlertTriangle size={18} className="shrink-0 text-red-400" /> : <Info size={18} className="shrink-0 text-cyan-hi" />}
        <span className="flex-1">{t.text}</span>
        <button aria-label="Dismiss" onClick={() => setToasts(x => x.filter(y => y.id !== t.id))} className="text-white/60 hover:text-white"><X size={15} /></button>
      </div>)}
    </div>
  </ConfirmCtx.Provider></ToastCtx.Provider>
}

export const fmtBytes = (n: number | null) => n == null ? '—' : n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`
export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 604800) return `${Math.floor(s / 86400)} d ago`; return new Date(iso).toLocaleDateString()
}
