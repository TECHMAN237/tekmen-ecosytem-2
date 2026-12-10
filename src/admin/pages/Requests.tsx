// Inbox for what visitors send from the website (when they choose "Send to TEKMEN" instead of WhatsApp):
// free consultations, TEKMEN Revolution Team applications, TEKMEN Revolution Community registrations.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox, Search, Mail, MessageCircle, Phone, Copy, Trash2, ArrowLeft, Download, CalendarClock, StickyNote, Clock, Hash, Globe2 } from 'lucide-react'
import { useAdmin } from '../context'
import { deleteRequest, friendlyError, getRequest, listRequests, updateRequest, type InboundRequest, type RequestKind, type RequestStatus } from '../api'
import { Alert, Button, Card, EmptyState, Select, Skeleton, Textarea, timeAgo, useConfirm, useToast } from '../ui'
import { REQUEST_FLOW, REQUEST_KIND, REQUEST_STATUS } from '../types'

const KINDS: RequestKind[] = ['consultation', 'team', 'community']

/** WhatsApp needs the international number; Cameroonian mobiles typed locally (6XXXXXXXX) get +237. */
export function waNumber(phone: string): string {
  let d = phone.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.length === 9 && d.startsWith('6')) d = '237' + d
  return d
}
const firstName = (n: string) => n.trim().split(/\s+/)[0]
const fmtDate = (d: string) => new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function RequestsPage() {
  const { newRequests, refreshRequests } = useAdmin()
  const [params, setParams] = useSearchParams()
  const kind = (KINDS.find(k => k === params.get('kind')) ?? '') as RequestKind | ''
  const status = params.get('status') ?? 'open' // 'open' | 'all' | a status
  const statusFilter = (status === 'all' ? '' : status) as RequestStatus | 'open' | ''
  const q = params.get('q') ?? ''
  const openId = params.get('id')
  const [search, setSearch] = useState(q)
  const [data, setData] = useState<{ items: InboundRequest[]; total: number } | null>(null)
  const [err, setErr] = useState('')
  const toast = useToast()
  const reqId = useRef(0)

  const setP = (patch: Record<string, string | null>) => {
    const n = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k)
    setParams(n, { replace: true })
  }
  const load = useCallback(() => {
    const id = ++reqId.current; setErr('')
    listRequests({ kind, status: statusFilter, q, pageSize: 100 })
      .then(r => { if (id === reqId.current) setData(r) })
      .catch(e => { if (id === reqId.current) setErr(e?.code === '42P01' || /inbound_requests/.test(e?.message ?? '') ? 'The requests table is missing: apply the migration 20261210000000_content_types_and_requests.sql in Supabase.' : friendlyError(e)) })
  }, [kind, statusFilter, q])
  useEffect(() => { setData(null); load() }, [load])
  useEffect(() => setSearch(q), [q])
  useEffect(() => { const t = setTimeout(() => { if (search !== q) setP({ q: search.trim() }) }, 350); return () => clearTimeout(t) }, [search]) // eslint-disable-line react-hooks/exhaustive-deps
  // new requests arriving while the page is open
  useEffect(() => { load() }, [newRequests]) // eslint-disable-line react-hooks/exhaustive-deps

  const onChanged = (r: InboundRequest | null, removedId?: string) => {
    setData(d => d && ({ ...d, items: removedId ? d.items.filter(i => i.id !== removedId) : d.items.map(i => i.id === r!.id ? r! : i), total: removedId ? d.total - 1 : d.total }))
    refreshRequests()
    if (removedId) setP({ id: null })
  }
  const exportCsv = async () => {
    try {
      const { items } = await listRequests({ kind, status: statusFilter, q, pageSize: 1000 })
      const cols: [string, (r: InboundRequest) => string][] = [
        ['reference', r => r.reference], ['type', r => REQUEST_KIND[r.kind].label], ['status', r => REQUEST_STATUS[r.status].label], ['received', r => r.created_at],
        ['name', r => r.full_name], ['email', r => r.email ?? ''], ['phone', r => r.phone ?? ''], ['topic', r => r.topic ?? ''], ['message', r => r.message ?? ''],
        ['level', r => r.details?.level ?? ''], ['interests', r => (r.details?.interests ?? []).join('; ')], ['preferred date', r => r.preferred_date ?? ''],
        ['preferred time', r => r.preferred_time ?? ''], ['scheduled', r => r.scheduled_at ?? ''], ['notes', r => r.admin_notes ?? ''],
      ]
      const esc = (v: string) => /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
      const csv = '﻿' + [cols.map(c => c[0]).join(','), ...items.map(r => cols.map(c => esc(c[1](r))).join(','))].join('\n')
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      a.download = `tekmen-requests-${kind || 'all'}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch (e) { toast('error', friendlyError(e)) }
  }
  const totalNew = newRequests ? newRequests.consultation + newRequests.team + newRequests.community : 0

  return <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-2xl font-extrabold text-navy">Requests</h1>
        <p className="mt-1 text-sm text-slate-500">What visitors send from the website with <em>Send to TEKMEN</em>: consultations, Team applications and Community registrations.</p></div>
      <Button icon={<Download size={16} />} onClick={exportCsv}>Export CSV</Button>
    </div>

    <div role="tablist" aria-label="Request type" className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 ring-1 ring-slate-200">
      {([['', 'All requests', Inbox, totalNew] as const, ...KINDS.map(k => [k, REQUEST_KIND[k].plural, REQUEST_KIND[k].icon, newRequests?.[k] ?? 0] as const)]).map(([k, label, I, n]) => {
        const on = kind === k
        return <button key={k || 'all'} role="tab" aria-selected={on} onClick={() => setP({ kind: k, id: null })}
          className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-navy text-white shadow-md shadow-navy/20' : 'text-slate-600 hover:bg-slate-50 hover:text-navy'}`}>
          <I size={16} />{label}{n > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-r from-royal to-violet px-1.5 text-[10.5px] font-bold text-white">{n}</span>}
        </button>
      })}
    </div>

    <Card className="p-3"><div className="flex flex-col gap-2 md:flex-row">
      <label className="relative flex-1"><span className="sr-only">Search</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, phone, reference…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-royal focus:ring-4 focus:ring-royal/10" /></label>
      <Select aria-label="Status" value={status} onChange={e => setP({ status: e.target.value === 'open' ? '' : e.target.value, id: null })} className="md:w-52">
        <option value="open">Open (to handle)</option><option value="all">All statuses</option>
        {(Object.keys(REQUEST_STATUS) as RequestStatus[]).map(s => <option key={s} value={s}>{REQUEST_STATUS[s].label}</option>)}
      </Select>
    </div></Card>

    {err && <Alert tone="error">{err} <button className="ml-2 font-semibold underline" onClick={load}>Retry</button></Alert>}

    <div className="grid gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className={openId ? 'hidden lg:block' : ''}>
        <Card className="overflow-hidden">
          {data === null ? <div className="space-y-3 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
            : data.items.length === 0 ? <EmptyState icon={<Inbox />} title={q || status !== 'open' ? 'No request matches' : 'Inbox zero'} text={q || status !== 'open' ? 'Try another search or status.' : 'New requests sent from the website will appear here.'} />
            : <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">{data.items.map(r => <li key={r.id}><RequestRow r={r} active={r.id === openId} onClick={() => setP({ id: r.id })} /></li>)}</ul>}
          {data && data.total > data.items.length && <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Showing the {data.items.length} most recent of {data.total}. Use search or Export CSV for the rest.</p>}
        </Card>
      </div>
      <div className={openId ? '' : 'hidden lg:block'}>
        {openId ? <RequestDetail key={openId} id={openId} cached={data?.items.find(i => i.id === openId)} onBack={() => setP({ id: null })} onChanged={onChanged} />
          : <Card className="grid min-h-[320px] place-items-center p-8 text-center"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-royal/10 to-violet/10 text-royal"><Inbox /></span>
            <p className="mt-4 font-bold text-navy">Select a request</p><p className="mt-1 text-sm text-slate-500">Its details, contact buttons and status appear here.</p></div></Card>}
      </div>
    </div>
  </div>
}

function Avatar({ name, kind }: { name: string; kind: RequestKind }) {
  const ini = name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, ${REQUEST_KIND[kind].accent}, #101A39)` }}>{ini || '?'}</span>
}
function StatusPill({ s }: { s: RequestStatus }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${REQUEST_STATUS[s].cls}`}>{REQUEST_STATUS[s].label}</span>
}

function RequestRow({ r, active, onClick }: { r: InboundRequest; active: boolean; onClick: () => void }) {
  const K = REQUEST_KIND[r.kind]
  return <button type="button" onClick={onClick} className={`relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${active ? 'bg-royal/[0.06]' : 'hover:bg-slate-50'}`}>
    {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-royal to-violet" />}
    <Avatar name={r.full_name} kind={r.kind} />
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2"><span className={`truncate text-sm ${r.status === 'new' ? 'font-extrabold text-navy' : 'font-semibold text-navy/90'}`}>{r.full_name}</span>{r.status === 'new' && <span className="h-2 w-2 shrink-0 rounded-full bg-violet" aria-label="New" />}</span>
      <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500"><K.icon size={12} className="shrink-0" />{K.label}{r.topic ? ` · ${r.topic}` : ''}</span>
      {r.message && <span className="mt-1 line-clamp-1 block text-xs text-slate-400">{r.message}</span>}
    </span>
    <span className="flex shrink-0 flex-col items-end gap-1.5"><span className="text-[11px] text-slate-400">{timeAgo(r.created_at)}</span><StatusPill s={r.status} /></span>
  </button>
}

function RequestDetail({ id, cached, onBack, onChanged }: { id: string; cached?: InboundRequest; onBack: () => void; onChanged: (r: InboundRequest | null, removedId?: string) => void }) {
  const [r, setR] = useState<InboundRequest | null>(cached ?? null)
  const [err, setErr] = useState('')
  const [notes, setNotes] = useState(cached?.admin_notes ?? '')
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const toast = useToast(); const confirm = useConfirm()
  useEffect(() => {
    getRequest(id).then(x => { setR(x); setNotes(x.admin_notes ?? ''); setWhen(x.scheduled_at ? toLocalInput(x.scheduled_at) : '') }).catch(e => setErr(friendlyError(e)))
  }, [id])
  if (err) return <Alert tone="error">{err}</Alert>
  if (!r) return <Card className="space-y-3 p-6"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-32" /></Card>
  const K = REQUEST_KIND[r.kind]

  const patch = async (p: Parameters<typeof updateRequest>[1], label: string, key: string) => {
    setBusy(key)
    try { const n = await updateRequest(r.id, p); setR(n); onChanged(n); toast('success', label) } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) }
  }
  const remove = async () => {
    if (!(await confirm({ title: 'Delete this request?', danger: true, confirm: 'Delete permanently', body: <>The request from <strong>{r.full_name}</strong> ({r.reference}) will be erased. To keep it but hide it, set it to <em>Archived</em>.</> }))) return
    setBusy('delete')
    try { await deleteRequest(r.id); toast('success', 'Request deleted.'); onChanged(null, r.id) } catch (e) { toast('error', friendlyError(e)) } finally { setBusy(null) }
  }
  const greeting = `Hello ${firstName(r.full_name)}, this is TEKMEN Revolution about your ${K.label.toLowerCase()} request (${r.reference}).`
  const wa = r.phone ? `https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(greeting + '\n\n')}` : null
  const mail = r.email ? `mailto:${r.email}?subject=${encodeURIComponent(`Your ${K.label.toLowerCase()} request (${r.reference}) — TEKMEN Revolution`)}&body=${encodeURIComponent(greeting + '\n\n')}` : null
  const copy = (v: string) => { try { void navigator.clipboard.writeText(v); toast('info', 'Copied.') } catch { /* blocked */ } }

  return <Card className="overflow-hidden">
    <div className="relative overflow-hidden bg-[#0a0f22] p-6 text-white">
      <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full blur-3xl" style={{ background: `${K.accent}55` }} aria-hidden />
      <button onClick={onBack} className="relative mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white lg:hidden"><ArrowLeft size={14} />All requests</button>
      <div className="relative flex flex-wrap items-start gap-4">
        <Avatar name={r.full_name} kind={r.kind} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold">{r.full_name}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
            <span className="inline-flex items-center gap-1"><K.icon size={12} />{K.label}</span>
            <button onClick={() => copy(r.reference)} className="inline-flex items-center gap-1 font-mono hover:text-white"><Hash size={12} />{r.reference}</button>
            <span className="inline-flex items-center gap-1"><Clock size={12} />{new Date(r.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
          </p>
        </div>
        <StatusPill s={r.status} />
      </div>
      <div className="relative mt-5 flex flex-wrap gap-2">
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl grad-btn px-4 py-2.5 text-sm font-semibold shadow-lg shadow-royal/30 hover:brightness-110"><MessageCircle size={16} />Reply on WhatsApp</a>}
        {mail && <a href={mail} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15 hover:bg-white/15"><Mail size={16} />Reply by email</a>}
        {r.phone && <a href={`tel:+${waNumber(r.phone)}`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15 hover:bg-white/15"><Phone size={16} />Call</a>}
      </div>
    </div>

    <div className="space-y-6 p-6">
      <dl className="grid gap-4 sm:grid-cols-2">
        {r.email && <Info label="Email"><span className="break-all">{r.email}</span><CopyBtn onClick={() => copy(r.email!)} /></Info>}
        {r.phone && <Info label="WhatsApp / phone">{r.phone}<CopyBtn onClick={() => copy(r.phone!)} /></Info>}
        {r.topic && <Info label={K.topic}>{r.topic}</Info>}
        {r.details?.level && <Info label="Experience level">{r.details.level}</Info>}
        {r.kind === 'consultation' && <Info label="Preferred slot">{r.preferred_date ? fmtDate(r.preferred_date) : 'Flexible date'}{r.preferred_time ? ` · ${r.preferred_time}` : ''}</Info>}
        {r.details?.language && <Info label="Browser language"><Globe2 size={13} className="mr-1 inline text-slate-400" />{r.details.language}</Info>}
      </dl>
      {r.details?.interests && r.details.interests.length > 0 && <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Areas of interest</p>
        <div className="flex flex-wrap gap-1.5">{r.details.interests.map(i => <span key={i} className="rounded-full bg-royal/10 px-3 py-1 text-xs font-semibold text-royal">{i}</span>)}</div></div>}
      {r.message && <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{K.message}</p>
        <blockquote className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 ring-1 ring-slate-100">{r.message}</blockquote></div>}

      <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Status</p>
        <div className="flex flex-wrap gap-2">{REQUEST_FLOW[r.kind].map(s => { const on = r.status === s; return <button key={s} type="button" disabled={!!busy} aria-pressed={on}
          onClick={() => !on && patch({ status: s }, `Marked as ${REQUEST_STATUS[s].label.toLowerCase()}.`, s)}
          className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition disabled:opacity-60 ${on ? 'bg-navy text-white shadow-md' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-navy hover:ring-slate-300'}`}>{busy === s ? '…' : REQUEST_STATUS[s].label}</button> })}</div>
      </div>

      {r.kind === 'consultation' && <div className="rounded-2xl bg-gradient-to-br from-royal/[0.05] to-violet/[0.06] p-4 ring-1 ring-royal/10">
        <p className="flex items-center gap-2 text-sm font-bold text-navy"><CalendarClock size={16} className="text-royal" />Confirmed appointment</p>
        <p className="mt-0.5 text-xs text-slate-500">Set the date and time agreed with {firstName(r.full_name)}; the request moves to <em>Scheduled</em>.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-royal focus:ring-4 focus:ring-royal/10" />
          <Button variant="primary" loading={busy === 'when'} disabled={!when} onClick={() => patch({ scheduled_at: new Date(when).toISOString(), status: 'scheduled' }, 'Appointment saved.', 'when')}>Save</Button>
        </div>
        {r.scheduled_at && <p className="mt-2 text-sm font-semibold text-royal">{new Date(r.scheduled_at).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</p>}
      </div>}

      <div><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><StickyNote size={13} />Internal notes</p>
        <Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} maxLength={4000} placeholder="Only administrators see these notes." />
        <div className="mt-2 flex justify-end"><Button size="sm" loading={busy === 'notes'} disabled={notes === (r.admin_notes ?? '')} onClick={() => patch({ admin_notes: notes.trim() || null }, 'Notes saved.', 'notes')}>Save notes</Button></div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-400">{r.updated_at !== r.created_at ? `Updated ${timeAgo(r.updated_at)}` : 'Not handled yet'}{r.details?.page ? ` · sent from ${r.details.page}` : ''}</p>
        <Button size="sm" variant="ghost" className="!text-red-600 hover:!bg-red-50" icon={<Trash2 size={14} />} loading={busy === 'delete'} onClick={remove}>Delete</Button>
      </div>
    </div>
  </Card>
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded-xl bg-white p-3 ring-1 ring-slate-100"><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt><dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-navy">{children}</dd></div>
}
const CopyBtn = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} aria-label="Copy" title="Copy" className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy"><Copy size={13} /></button>
function toLocalInput(iso: string) { const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }
