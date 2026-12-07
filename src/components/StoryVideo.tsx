// "The story of TEKMEN Revolution" (rendered with Remotion from /video, see video/README.md).
// Accessible modal player: focus trap, Esc to close, keyboard shortcuts, English / French narration (English by
// default; one file per language, same picture), EN/FR captions, chapter markers, end-card calls to action.
// The video is only requested when the modal opens.
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Play, X, Captions, Users, Network, RotateCcw, Languages } from 'lucide-react'
import { scroller } from '../lib/scrollState'
import { JOIN_COMMUNITY } from '../data/site'
import { STORY_TIMING } from '../data/story-video.generated'

type Voice = 'en' | 'fr'
export const STORY_VIDEO = {
  title: 'The story of TEKMEN Revolution',
  files: {
    en: { mp4: '/video/tekmen-story.mp4', webm: '/video/tekmen-story.webm' },
    fr: { mp4: '/video/tekmen-story.fr.mp4', webm: '/video/tekmen-story.fr.webm' },
  } satisfies Record<Voice, { mp4: string; webm: string }>,
  poster: '/video/tekmen-story-poster.webp',
  captions: [{ lang: 'en', label: 'English', src: '/video/tekmen-story.en.vtt' }, { lang: 'fr', label: 'Français', src: '/video/tekmen-story.fr.vtt' }],
  chaptersVtt: '/video/tekmen-story.chapters.vtt',
}
// Timing comes from the video itself (video/src/timeline.ts → src/data/story-video.generated.ts, written by the render).
export const CHAPTERS = STORY_TIMING.chapters
const END_CARD_AT = STORY_TIMING.endCardAt // the video's own end card
// Preferred first. If one fails to download or to decode on a device, the player falls back to the next.
const sourcesFor = (voice: Voice) => [{ src: STORY_VIDEO.files[voice].webm, type: 'video/webm' }, { src: STORY_VIDEO.files[voice].mp4, type: 'video/mp4' }]
type ChapterId = (typeof CHAPTERS)[number]['id']

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Player({ startAt = 0, onClose }: { startAt?: number; onClose: () => void }) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const navigate = useNavigate()
  const [t, setT] = useState(0)
  const [ended, setEnded] = useState(false)
  const [cc, setCc] = useState<'off' | 'en' | 'fr'>('en')
  const [voice, setVoice] = useState<Voice>('en')
  const [failed, setFailed] = useState(false)
  const [sources, setSources] = useState(() => sourcesFor('en'))
  const resumeAt = useRef(startAt)
  const resumePlaying = useRef(true)

  // A file can download fine and still fail to decode on a given device (media error on <video>):
  // drop that format and retry with the next one from the same position. Download failures fire on
  // <source>, and the browser already moves on to the next <source> by itself.
  const onMediaError = (e: SyntheticEvent<HTMLVideoElement | HTMLSourceElement>) => {
    const el = e.target as HTMLElement
    if (el.tagName === 'SOURCE') { if (el.getAttribute('src') === sources[sources.length - 1].src) setFailed(true); return }
    const v = video.current
    const rest = v ? sources.filter(s => !v.currentSrc.endsWith(s.src)) : []
    if (!v || !rest.length || rest.length === sources.length) { setFailed(true); return }
    resumeAt.current = v.currentTime
    resumePlaying.current = !v.paused
    setSources(rest)
  }
  const mounted = useRef(false)
  useEffect(() => { if (mounted.current) video.current?.load(); mounted.current = true }, [sources]) // re-run source selection

  // narration language: same picture, another file; keep the position and the play/pause state.
  // Captions follow the narration unless they are off.
  const switchVoice = (next: Voice) => {
    if (next === voice) return
    const v = video.current
    if (v) { resumeAt.current = v.currentTime; resumePlaying.current = !v.paused && !v.ended }
    setVoice(next); setFailed(false); setSources(sourcesFor(next))
    setCc(c => (c === 'off' ? 'off' : next))
  }

  // captions: exactly one track showing (or none)
  const applyCaptions = useCallback((mode: 'off' | 'en' | 'fr') => {
    const v = video.current; if (!v) return
    for (const tr of Array.from(v.textTracks)) if (tr.kind === 'captions' || tr.kind === 'subtitles') tr.mode = tr.language === mode ? 'showing' : 'disabled'
  }, [])
  useEffect(() => { applyCaptions(cc) }, [cc, applyCaptions])

  useEffect(() => {
    scroller.lock()
    const prev = document.activeElement as HTMLElement | null
    panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => { video.current?.pause(); scroller.unlock(); prev?.focus?.() }
  }, [])

  const seek = (s: number) => { const v = video.current; if (!v) return; v.currentTime = Math.max(0, Math.min(v.duration || STORY_TIMING.duration, s)); setEnded(false); void v.play().catch(() => {}) }
  const go = (to: string) => { onClose(); navigate(to) }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const v = video.current
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    if (e.key === 'Tab') { // focus trap
      const f = Array.from(panel.current?.querySelectorAll<HTMLElement>('button, [href], video, [tabindex]:not([tabindex="-1"])') ?? []).filter(el => !el.hasAttribute('disabled'))
      if (!f.length) return
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      return
    }
    const onVideo = e.target === v, onButton = (e.target as HTMLElement).tagName === 'BUTTON'
    if (!v || onVideo) return // the native controls already handle keys when the video has focus
    const k = e.key.toLowerCase()
    if ((k === ' ' && !onButton) || k === 'k') { e.preventDefault(); if (v.paused) void v.play().catch(() => {}); else v.pause() }
    else if (k === 'arrowright') { e.preventDefault(); seek(v.currentTime + 5) }
    else if (k === 'arrowleft') { e.preventDefault(); seek(v.currentTime - 5) }
    else if (k === 'm') v.muted = !v.muted
    else if (k === 'c') setCc(c => (c === 'off' ? 'en' : c === 'en' ? 'fr' : 'off'))
    else if (k === 'l') switchVoice(voice === 'en' ? 'fr' : 'en')
    else if (k === 'f') { if (document.fullscreenElement) void document.exitFullscreen(); else void v.requestFullscreen?.().catch(() => {}) }
  }

  const active = [...CHAPTERS].reverse().find(c => t >= c.start)?.id
  const showEnd = ended || t >= END_CARD_AT
  return (
    <div data-lenis-prevent className="fade-in fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-night/90 p-3 backdrop-blur-md sm:p-6" onClick={onClose}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown} onClick={e => e.stopPropagation()}
        className="modal-in w-full max-w-5xl rounded-3xl border border-white/10 bg-[#0b1030] p-3 text-white shadow-2xl shadow-black/60 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-4 px-1">
          <h2 id={titleId} className="text-base font-extrabold tracking-[-0.01em] sm:text-lg">{STORY_VIDEO.title}</h2>
          <button data-autofocus type="button" onClick={onClose} aria-label="Close video" className="press grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 hover:bg-white/20"><X size={18} /></button>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          {failed ? (
            <div className="grid aspect-video place-items-center p-8 text-center text-sm text-white/70">The video couldn't be loaded right now. Please try again in a moment.</div>
          ) : (
            <video ref={video} className="aspect-video w-full" controls autoPlay playsInline preload="metadata" poster={STORY_VIDEO.poster}
              onLoadedMetadata={e => {
                const v = e.currentTarget
                applyCaptions(cc)
                if (resumeAt.current) v.currentTime = resumeAt.current
                if (resumePlaying.current) void v.play().catch(() => {}); else v.pause()
              }}
              onTimeUpdate={e => setT(e.currentTarget.currentTime)} onEnded={() => setEnded(true)} onPlay={() => setEnded(false)}
              onError={onMediaError} aria-describedby={`${titleId}-desc`}>
              {sources.map(s => <source key={s.src} src={s.src} type={s.type} onError={onMediaError} />)}
              {STORY_VIDEO.captions.map(c => <track key={c.lang} kind="captions" srcLang={c.lang} label={c.label} src={c.src} default={c.lang === 'en'} />)}
              <track kind="chapters" srcLang="en" label="Chapters" src={STORY_VIDEO.chaptersVtt} />
            </video>
          )}
          {/* end card: interactive calls to action over the video's own end card */}
          {showEnd && !failed && (
            <div className="fade-in pointer-events-none absolute inset-x-0 bottom-14 flex justify-center px-4 sm:bottom-20">
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-night/70 p-2.5 backdrop-blur-md">
                <button type="button" onClick={() => go(JOIN_COMMUNITY)} className="press inline-flex items-center gap-2 rounded-full grad-btn px-5 py-3 text-sm font-bold shadow-lg shadow-royal/40"><Users size={16} />Join the Community</button>
                <button type="button" onClick={() => go('/#ecosystem')} className="press inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold hover:bg-white/10"><Network size={16} />Discover our pillars</button>
                <button type="button" onClick={() => seek(0)} className="press inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white/75 hover:text-white"><RotateCcw size={15} />Replay</button>
              </div>
            </div>
          )}
        </div>

        {/* chapters + captions */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <nav aria-label="Chapters" className="flex flex-wrap gap-1.5">
            {CHAPTERS.map(c => (
              <button key={c.id} type="button" onClick={() => seek(c.start)} aria-current={active === c.id ? 'true' : undefined}
                className={`press rounded-full px-3 py-1.5 text-xs font-semibold transition ${active === c.id ? 'bg-white text-navy' : 'bg-white/[0.07] text-white/75 hover:bg-white/15 hover:text-white'}`}>
                <span className="mr-1.5 font-mono text-[10px] opacity-60">{fmt(c.start)}</span>{c.label}
              </button>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Narration language" className="flex items-center gap-1 rounded-full bg-white/[0.07] p-1 text-xs font-semibold">
              <Languages size={15} className="mx-1.5 text-white/60" aria-hidden />
              <span className="sr-only">Voice</span>
              {(['en', 'fr'] as const).map(m => (
                <button key={m} type="button" onClick={() => switchVoice(m)} aria-pressed={voice === m} lang={m} aria-label={m === 'en' ? 'English narration' : 'Narration en français'}
                  className={`rounded-full px-2.5 py-1 ${voice === m ? 'bg-white text-navy' : 'text-white/70 hover:text-white'}`}>{m.toUpperCase()}</button>
              ))}
            </div>
            <div role="group" aria-label="Captions" className="flex items-center gap-1 rounded-full bg-white/[0.07] p-1 text-xs font-semibold">
              <Captions size={15} className="mx-1.5 text-white/60" aria-hidden />
              {(['en', 'fr', 'off'] as const).map(m => (
                <button key={m} type="button" onClick={() => setCc(m)} aria-pressed={cc === m} className={`rounded-full px-2.5 py-1 ${cc === m ? 'bg-white text-navy' : 'text-white/70 hover:text-white'}`}>{m === 'off' ? 'Off' : m.toUpperCase()}</button>
              ))}
            </div>
          </div>
        </div>
        <p id={`${titleId}-desc`} className="mt-2 px-1 text-[11px] text-white/45">Keyboard: Space or K play/pause · ← → 5 s · M mute · L narration EN/FR · C captions · F full screen · Esc close</p>
      </div>
    </div>
  )
}

/** "Watch our video" / "Discover our story" trigger. Opens the player (optionally at a chapter). */
export function StoryVideoButton({ label = 'Watch our video', tone = 'dark', chapter, className = '' }: { label?: string; tone?: 'dark' | 'solid' | 'light'; chapter?: ChapterId; className?: string }) {
  const [open, setOpen] = useState(false)
  const startAt = CHAPTERS.find(c => c.id === chapter)?.start ?? 0
  const styles = {
    dark: 'py-2 pl-2 pr-4 text-white/85 hover:text-white',
    light: 'py-2 pl-2 pr-4 text-navy hover:text-royal',
    solid: 'bg-navy py-2 pl-2 pr-5 text-white hover:bg-royal',
  }[tone]
  const disc = tone === 'light' ? 'bg-navy/10 ring-navy/15 text-navy' : 'bg-white/10 ring-white/25 text-white'
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`press group inline-flex items-center gap-3 rounded-full text-sm font-semibold ${styles} ${className}`}>
      <span className={`relative grid h-10 w-10 place-items-center rounded-full ring-1 backdrop-blur transition group-hover:scale-105 ${disc}`}>
        <span className="svc-pulse absolute inset-0 rounded-full border border-cyan-hi/60" aria-hidden />
        <Play size={15} className="translate-x-px fill-current" />
      </span>
      {label}
    </button>
    {open && createPortal(<Player startAt={startAt} onClose={() => setOpen(false)} />, document.body)}
  </>
}
