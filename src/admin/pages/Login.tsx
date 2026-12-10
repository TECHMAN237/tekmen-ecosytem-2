import { useState, type FormEvent } from 'react'
import { Lock, Mail, Palette, Cpu, Trophy, Users } from 'lucide-react'
import { supabase } from '../supabase'
import { Alert, Button, Field, Input } from '../ui'
import { DEMO } from '../demo'

const PILLARS: [string, string, typeof Palette][] = [
  ['TEKMEN Revolution Agency', 'Visuals, videos, websites', Palette], ['TEKMEN Innovation Solutions', 'Technology projects', Cpu],
  ['TEKMEN Revolution Team', 'Competitions & results', Trophy], ['TEKMEN Revolution Community', 'Members & activities', Users],
]
function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <div className="relative grid min-h-screen overflow-hidden bg-[#0a0f22] lg:grid-cols-[1.1fr_1fr]">
    <div className="dotgrid absolute inset-0" aria-hidden />
    <div className="blob absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet/25 blur-3xl" aria-hidden />
    <div className="blob absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-royal/20 blur-3xl" style={{ animationDelay: '-7s' }} aria-hidden />
    <div className="relative hidden flex-col justify-between p-12 text-white lg:flex">
      <div className="flex items-center gap-3"><img src="/img/logo.png" alt="" className="h-11 w-11 rounded-xl ring-1 ring-white/10" /><div><p className="font-extrabold tracking-wide">TEKMEN Revolution</p><p className="text-xs text-white/50">Admin dashboard</p></div></div>
      <div>
        <h2 className="max-w-md text-4xl font-extrabold leading-[1.1] tracking-[-0.03em]">One dashboard for the whole <span className="bg-gradient-to-r from-[#8aa4ff] to-[#b39bff] bg-clip-text text-transparent">ecosystem</span>.</h2>
        <p className="mt-4 max-w-md text-white/60">Publish the portfolio of the four branches and answer every consultation, Team application and Community registration.</p>
        <ul className="mt-8 grid max-w-lg grid-cols-2 gap-3">{PILLARS.map(([n, t, I]) => <li key={n} className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
          <I size={18} className="text-[#8aa4ff]" /><p className="mt-2 text-sm font-bold leading-tight">{n}</p><p className="mt-0.5 text-xs text-white/50">{t}</p></li>)}</ul>
      </div>
      <p className="text-xs text-white/35">One Techman became many. Together, we are building a revolution.</p>
    </div>
    <div className="relative grid place-items-center p-5">
      <div className="modal-in w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-black/30">
        <div className="flex items-center gap-3 lg:hidden"><img src="/img/logo.png" alt="" className="h-10 w-10 rounded-xl" /><div><p className="text-sm font-extrabold text-navy">TEKMEN Revolution</p><p className="text-xs text-slate-500">Admin dashboard</p></div></div>
        <h1 className="mt-7 text-2xl font-extrabold text-navy lg:mt-0">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  </div>
}

export function LoginPage() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [info, setInfo] = useState('')
  const [mode, setMode] = useState<'login' | 'reset'>('login')

  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return
    setErr(''); setInfo('')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Enter a valid email address.')
    setBusy(true)
    try {
      if (mode === 'login') {
        if (!password) { setErr('Enter your password.'); return }
        const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
        if (error) setErr(/invalid login/i.test(error.message) ? 'Incorrect email or password.' : /not confirmed/i.test(error.message) ? 'Confirm your email address first (check your inbox).' : /rate|too many/i.test(error.message) ? 'Too many attempts. Wait a minute and try again.' : error.message)
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` })
        if (error) setErr(error.message); else setInfo('If this email has an account, a reset link is on its way.')
      }
    } finally { setBusy(false) }
  }

  return <Shell title={mode === 'login' ? 'Sign in to the dashboard' : 'Reset your password'} subtitle={mode === 'login' ? 'Administrator access only.' : 'We will email you a secure reset link.'}>
    {DEMO && <Alert tone="info" className="mb-4"><strong>Demo mode:</strong> no Supabase is connected, so any email and password will sign you in to a preview with sample data.</Alert>}
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Email" htmlFor="email"><div className="relative"><Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className="pl-10" /></div></Field>
      {mode === 'login' && <Field label="Password" htmlFor="pw"><div className="relative"><Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input id="pw" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="pl-10" /></div></Field>}
      {err && <Alert tone="error">{err}</Alert>}
      {info && <Alert tone="success">{info}</Alert>}
      <Button type="submit" variant="primary" loading={busy} className="w-full !py-3">{mode === 'login' ? 'Sign in' : 'Send reset link'}</Button>
      <button type="button" onClick={() => { setMode(m => m === 'login' ? 'reset' : 'login'); setErr(''); setInfo('') }} className="w-full text-center text-sm font-semibold text-royal hover:underline">{mode === 'login' ? 'Forgot your password?' : 'Back to sign in'}</button>
    </form>
    <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400"><a href="/" className="hover:text-royal">← Back to the website</a></p>
  </Shell>
}

export function SetPasswordPage({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (pw.length < 10) return setErr('Use at least 10 characters.')
    if (pw !== pw2) return setErr('The two passwords do not match.')
    setBusy(true)
    const { error } = await supabase!.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) setErr(error.message); else onDone()
  }
  return <Shell title="Choose a new password" subtitle="This replaces your old password.">
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="New password" htmlFor="np" hint="At least 10 characters."><Input id="np" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field>
      <Field label="Repeat new password" htmlFor="np2"><Input id="np2" type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></Field>
      {err && <Alert tone="error">{err}</Alert>}
      <Button type="submit" variant="primary" loading={busy} className="w-full !py-3">Save password</Button>
    </form>
  </Shell>
}
