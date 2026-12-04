// TEKMEN AI: the site guide. Answers come from Google Gemini through our own server route (/api/chat,
// key server-side only) using the site's knowledge base (src/ai/knowledge.md). If the route is not
// available (no key yet, offline, or this widget runs inside a sister site without the API), it falls
// back to the guided pre-written answers below, so the widget never breaks.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, X, Send, RotateCcw } from 'lucide-react'

type Msg = { role: 'user' | 'assistant'; text: string; offline?: boolean; error?: boolean }

/* ------------------------------------------------------------------ guided fallback ---- */
type Rule = { keys: string[]; text: string }
const rules: Rule[] = [
  { keys: ['histoire', 'story', 'founder', 'fondateur', 'founded', 'fondé', 'zali', 'origin', 'who'], text: 'It started with one: **Zali Steeve**, the first Techman, founder and CEO of TEKMEN Revolution. Then came the connections: designers, engineers, developers, builders. One Techman became many, and together they came to create a revolution through technology.\n\n[Our story](/about) · [Watch the story](/#story)' },
  { keys: ['prix', 'price', 'cost', 'coût', 'coute', 'combien', 'tarif', 'montage', 'video', 'vidéo'], text: 'Prices are shown on the TEKMEN Agency pages (the final quote is always confirmed by the team).\n\n- [Video editing prices](/sites/agency/montage-video)\n- [Graphic design prices](/sites/agency/graphic-design)\n- [Websites & apps prices](/sites/agency/developpement-web)' },
  { keys: ['mobile', 'app', 'application', 'platform', 'plateforme', 'software', 'logiciel', 'ai', 'ia', 'iot'], text: 'For apps, platforms, AI and IoT, **TEKMEN Innovation Solutions** (the main branch) is the right team. It starts with a free consultation.\n\n[Where your project starts](/#how-it-starts) · [Book a free consultation](/contact#consultation)' },
  { keys: ['join', 'rejoindre', 'community', 'communauté', 'member', 'membre', 'learn', 'apprendre'], text: 'You can register on the Community page and generate your TEKMEN badge.\n\n[Join the Community](/community#join)' },
  { keys: ['raydar', 'child', 'enfant'], text: '**RAYDAR** is a TEKMEN Revolution project: a child-safety ecosystem (missing and found reports, verification, alerts), with a GPS/SOS wearable in development.\n\n[RAYDAR](/portfolio/project/raydar)' },
  { keys: ['project', 'projet', 'portfolio', 'work', 'réalisation'], text: 'Here are the projects built across the ecosystem, each with its real status.\n\n[All projects](/portfolio) · [Innovation Solutions projects](/portfolio/innovation)' },
  { keys: ['team', 'équipe', 'hackathon', 'compet'], text: '**TEKMEN Team** is the competitive side: hackathons, competitions and innovation challenges.\n\n[Meet the team](/team) · [Join the Team](/team/join)' },
  { keys: ['design', 'logo', 'flyer', 'marketing', 'brand', 'site web', 'website'], text: '**TEKMEN Agency** covers graphic design, video editing, websites and digital marketing.\n\n[TEKMEN Agency](/sites/agency/) · [Agency services](/sites/agency/services)' },
  { keys: ['contact', 'email', 'whatsapp', 'call', 'appeler'], text: 'You can reach the team at **techmenrevolution@gmail.com** or on WhatsApp.\n\n[Contact](/contact)' },
]
const fallbackRule: Rule = { keys: [], text: "I'm in guided mode right now, so I may not understand that. Try one of the suggestions, or contact the team at techmenrevolution@gmail.com.\n\n[Ecosystem](/ecosystem) · [Contact](/contact)" }
const guided = (q: string) => { const l = q.toLowerCase(); return (rules.find(r => r.keys.some(k => l.includes(k))) ?? fallbackRule).text }

const suggestions = ["Raconte-moi l'histoire de TEKMEN", 'Who founded TEKMEN?', 'Combien coûte un montage vidéo ?', 'I need a mobile app for my business', 'How do I join the community?', 'What is RAYDAR?', 'Show me your projects']

/* ------------------------------------------------------------- safe Markdown (subset) ---- */
const SAFE_HREF = /^(\/(?!\/)\S*|https?:\/\/\S+|mailto:\S+)$/i
function Inline({ text, onLink }: { text: string; onLink: (href: string) => void }) {
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`|(https?:\/\/[^\s)]+)/g
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const [, label, href, bold, em, code, bare] = m
    const url = href ?? bare
    if (url && SAFE_HREF.test(url)) {
      const external = /^https?:/i.test(url)
      out.push(<a key={k++} href={url} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={e => { if (!external && !url.startsWith('mailto:')) { e.preventDefault(); onLink(url) } }}
        className="font-semibold text-royal underline decoration-royal/30 underline-offset-2 hover:decoration-royal">{label ?? url}</a>)
    } else if (url) out.push(label ?? url) // unsafe link: show the text only
    else if (bold) out.push(<strong key={k++} className="font-semibold text-navy">{bold}</strong>)
    else if (em) out.push(<em key={k++}>{em}</em>)
    else if (code) out.push(<code key={k++} className="rounded bg-slate-100 px-1 text-[0.85em]">{code}</code>)
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return <>{out}</>
}
export function MarkdownLite({ text, onLink }: { text: string; onLink: (href: string) => void }) {
  const blocks: ReactNode[] = []
  const lines = text.replace(/\r/g, '').split('\n')
  let list: { ordered: boolean; items: string[] } | null = null, para: string[] = []
  const flushPara = () => { if (para.length) { blocks.push(<p key={blocks.length}><Inline text={para.join(' ')} onLink={onLink} /></p>); para = [] } }
  const flushList = () => { if (list) { const L = list; const Tag = L.ordered ? 'ol' : 'ul'; blocks.push(<Tag key={blocks.length} className={`${L.ordered ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}>{L.items.map((it, i) => <li key={i}><Inline text={it} onLink={onLink} /></li>)}</Tag>); list = null } }
  for (const raw of lines) {
    const line = raw.trim()
    const li = line.match(/^(?:[-*•]|(\d+)[.)])\s+(.*)$/)
    if (!line) { flushPara(); flushList(); continue }
    if (li) { flushPara(); const ordered = !!li[1]; if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] } } list.items.push(li[2]); continue }
    flushList(); para.push(line.replace(/^#{1,6}\s+/, ''))
  }
  flushPara(); flushList()
  return <div className="space-y-2">{blocks}</div>
}

/* ------------------------------------------------------------------------- widget ---- */
export function Assistant({ navigate, apiUrl = '/api/chat' }: { navigate: (to: string) => void; apiUrl?: string }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', text: "Hi! I'm **TEKMEN AI**. Ask me about TEKMEN Revolution, its services and prices, its projects, or how to join. Je parle aussi français." }])
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs, open, busy])
  useEffect(() => { if (open) inputRef.current?.focus() }, [open])
  useEffect(() => () => abort.current?.abort(), [])

  const setLast = (fn: (m: Msg) => Msg) => setMsgs(list => [...list.slice(0, -1), fn(list[list.length - 1])])

  async function ask(q: string) {
    const question = q.trim().slice(0, 1000)
    if (!question || busy) return
    const history: Msg[] = [...msgs, { role: 'user', text: question }]
    setMsgs([...history, { role: 'assistant', text: '' }]); setInput(''); setBusy(true)
    if (offline) { window.setTimeout(() => { setLast(() => ({ role: 'assistant', text: guided(question), offline: true })); setBusy(false) }, 350); return }
    const ac = new AbortController(); abort.current = ac
    try {
      const r = await fetch(apiUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac.signal,
        body: JSON.stringify({ messages: history.slice(1).filter(m => !m.error).slice(-12).map(m => ({ role: m.role, content: m.text })) }),
      })
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => null) as { error?: string; code?: string } | null
        if (r.status === 503 || r.status === 404 || r.status === 405 || !j) { setOffline(true); setLast(() => ({ role: 'assistant', text: guided(question), offline: true })) }
        else setLast(() => ({ role: 'assistant', text: j.error ?? 'Something went wrong. Please try again.', error: true }))
        return
      }
      const reader = r.body.getReader(); const dec = new TextDecoder()
      for (;;) { const { done, value } = await reader.read(); if (done) break; const chunk = dec.decode(value, { stream: true }); setLast(m => ({ ...m, text: m.text + chunk })) }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setOffline(true); setLast(() => ({ role: 'assistant', text: guided(question), offline: true }))
    } finally { setBusy(false); abort.current = null }
  }

  const go = (to: string) => { setOpen(false); navigate(to) }
  const reset = () => { abort.current?.abort(); setBusy(false); setMsgs(m => m.slice(0, 1)) }

  return (
    <>
      {open && (
        <div role="dialog" aria-label="TEKMEN AI assistant" data-lenis-prevent onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}
          className="pop fixed bottom-24 right-4 z-50 flex max-h-[min(640px,calc(100svh-8rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-w-md">
          <div className="grad-btn flex items-center justify-between gap-3 px-4 py-3 text-white">
            <div className="min-w-0"><p className="text-sm font-bold">TEKMEN AI</p><p className="truncate text-[11px] text-white/80">{offline ? 'Guided mode · pre-written answers' : 'AI guide · answers from the TEKMEN site, may contain mistakes'}</p></div>
            <div className="flex shrink-0 items-center gap-1">
              {msgs.length > 1 && <button type="button" onClick={reset} aria-label="New conversation" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15"><RotateCcw size={15} /></button>}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15"><X size={18} /></button>
            </div>
          </div>
          {/* min-h-0: a flex child may shrink below its content, so this list scrolls instead of being cut off */}
          <div role="log" aria-live="polite" aria-relevant="additions" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-mist p-4 text-sm leading-relaxed">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'text-right' : ''}>
                {m.role === 'user'
                  ? <p className="inline-block max-w-[88%] rounded-2xl bg-royal px-3.5 py-2 text-left text-white">{m.text}</p>
                  : <div className={`inline-block max-w-[92%] rounded-2xl px-3.5 py-2.5 text-left shadow-sm ${m.error ? 'bg-red-50 text-red-700' : 'bg-white text-slate-700'}`}>
                      {m.text ? <MarkdownLite text={m.text} onLink={go} /> : <span className="inline-flex gap-1 py-1" aria-label="TEKMEN AI is typing">{[0, 1, 2].map(d => <span key={d} className="h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animation: `dots 1s ${d * 0.15}s infinite` }} />)}</span>}
                    </div>}
              </div>))}
            {msgs.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{suggestions.map(s => <button key={s} type="button" onClick={() => void ask(s)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition-colors hover:border-royal hover:text-royal active:scale-[0.97]">{s}</button>)}</div>}
            <div ref={end} />
          </div>
          <form onSubmit={e => { e.preventDefault(); void ask(input) }} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} maxLength={1000} placeholder="Ask about TEKMEN… / Posez votre question…" aria-label="Your question" className="min-w-0 flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm outline-none focus:border-royal" />
            <button aria-label="Send" disabled={busy || !input.trim()} className="grid h-10 w-10 place-items-center rounded-full grad-btn text-white disabled:opacity-50"><Send size={16} /></button>
          </form>
        </div>)}
      <div className="fixed bottom-5 right-4 z-50"><span className="pulse-ring pointer-events-none absolute inset-0" aria-hidden />
        <button type="button" onClick={() => setOpen(o => !o)} aria-label={open ? 'Close TEKMEN AI assistant' : 'Open TEKMEN AI assistant'} aria-expanded={open} className="relative flex items-center gap-2 rounded-full grad-btn px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-royal/30 transition-[transform,filter] duration-150 hover:brightness-110 active:scale-[0.97]">
          <MessageCircle size={18} /><span className="hidden sm:inline">TEKMEN AI</span></button></div>
    </>
  )
}

export function HubAssistant() {
  const nav = useNavigate()
  // the sister sites are separate apps: full page load; everything else goes through the router
  return <Assistant navigate={to => (to.startsWith('/sites/') ? window.location.assign(to) : nav(to))} />
}

