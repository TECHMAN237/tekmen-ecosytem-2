import { useState, type FormEvent } from 'react'
import { LogOut, ShieldCheck } from 'lucide-react'
import { supabase } from '../supabase'
import { useAdmin } from '../context'
import { Alert, Button, Card, Field, Input, useToast } from '../ui'

export default function AccountPage() {
  const { email, session } = useAdmin()
  const toast = useToast()
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const change = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (pw.length < 10) return setErr('Use at least 10 characters.')
    if (pw !== pw2) return setErr('The two passwords do not match.')
    setBusy(true)
    const { error } = await supabase!.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) setErr(/reauth|recent/i.test(error.message) ? 'For security, sign out and sign in again, then change your password.' : error.message)
    else { setPw(''); setPw2(''); toast('success', 'Password changed.') }
  }
  return <div className="max-w-2xl space-y-6">
    <div><h1 className="text-2xl font-extrabold text-navy">Account Settings</h1></div>
    <Card className="flex items-center gap-4 p-5">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-royal to-violet text-xl font-bold uppercase text-white">{email.charAt(0)}</div>
      <div className="min-w-0"><p className="truncate font-bold text-navy">{email}</p><p className="flex items-center gap-1.5 text-sm text-emerald-700"><ShieldCheck size={15} />Administrator</p>
        <p className="text-xs text-slate-400">Last sign-in: {session.user.last_sign_in_at ? new Date(session.user.last_sign_in_at).toLocaleString() : '—'}</p></div>
    </Card>
    <Card className="p-5">
      <h2 className="font-bold text-navy">Change password</h2>
      <form onSubmit={change} noValidate className="mt-4 space-y-4">
        <Field label="New password" hint="At least 10 characters."><Input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></Field>
        <Field label="Repeat new password"><Input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></Field>
        {err && <Alert tone="error">{err}</Alert>}
        <Button type="submit" variant="primary" loading={busy}>Update password</Button>
      </form>
    </Card>
    <Card className="p-5">
      <h2 className="font-bold text-navy">Sessions</h2>
      <p className="mt-1 text-sm text-slate-500">Sign out of this browser, or of every device where this account is signed in.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button icon={<LogOut size={16} />} onClick={() => supabase!.auth.signOut()}>Sign out</Button>
        <Button variant="danger" icon={<LogOut size={16} />} onClick={() => supabase!.auth.signOut({ scope: 'global' })}>Sign out everywhere</Button>
      </div>
    </Card>
  </div>
}
