// Visual building blocks: brand backdrop, graded footage, glass/HUD frames, code stream,
// kinetic typography, light sweep and the node network. Deterministic (no Math.random) so
// every render is identical.
import React from 'react'
import { AbsoluteFill, Easing, Img, OffthreadVideo, continueRender, delayRender, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { FOOTAGE_LENGTHS } from './footage-lengths.generated'

// Manrope (variable font, SIL Open Font License) served from public/fonts: rendering needs no network
// (fetching it from Google Fonts made long renders fail on a flaky connection).
export const fontFamily = 'Manrope'
if (typeof document !== 'undefined' && !document.getElementById('manrope-face')) {
  const style = document.createElement('style')
  style.id = 'manrope-face'
  style.textContent = `@font-face { font-family: 'Manrope'; src: url('${staticFile('fonts/manrope-latin.woff2')}') format('woff2'); font-weight: 200 800; font-style: normal; font-display: block; }`
  document.head.appendChild(style)
  const handle = delayRender('Loading the Manrope font (local file)')
  Promise.all(['400', '500', '600', '700', '800'].map(w => document.fonts.load(`${w} 40px Manrope`))).finally(() => continueRender(handle))
}
export const C = { night: '#0c1124', navy: '#101A39', ink: '#070a18', royal: '#315FEA', violet: '#7654E8', cyan: '#5CD6F2', soft: '#8aa4ff', white: '#ffffff' }
export const GRAD = `linear-gradient(110deg, ${C.soft} 0%, ${C.royal} 45%, ${C.violet} 100%)`
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
export const fade = (f: number, a: number, b: number, from = 0, to = 1, ease = Easing.out(Easing.cubic)) => interpolate(f, [a, b], [from, to], { ...clamp, easing: ease })

/**
 * Background. Without `plate`: deep navy space, a faint grid and drifting particles.
 * With `plate` (a real landscape or scene, e.g. 'footage/sunrise.jpg'): the picture stays visible under a
 * see-through navy veil with a little warm daylight, so the film does not feel only blue (docs/tekmen/09).
 */
export const Backdrop: React.FC<{ glow?: string; plate?: string; plateOpacity?: number; blur?: number }> = ({ glow = C.violet, plate, plateOpacity = 0.6, blur = 0 }) => {
  const f = useCurrentFrame()
  const k = 1.08 + f * 0.0003 // slow camera push on the plate
  return (
    <AbsoluteFill style={{ background: plate ? C.ink : `radial-gradient(120% 90% at 50% 40%, #16205a 0%, ${C.night} 55%, ${C.ink} 100%)`, overflow: 'hidden' }}>
      {plate && <>
        <Img src={staticFile(plate)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: plateOpacity, transform: `scale(${k}) translateX(${Math.sin(f / 160) * 14}px)`, filter: `blur(${blur}px) saturate(1.05) brightness(.92)` }} />
        <AbsoluteFill style={{ background: 'radial-gradient(120% 95% at 50% 42%, rgba(22,32,90,.18) 0%, rgba(12,17,36,.5) 60%, rgba(7,10,24,.86) 100%)' }} />
        {/* soft warm daylight, the natural counterpoint to the brand blue */}
        <div style={{ position: 'absolute', width: 1100, height: 700, borderRadius: '50%', right: -260 + Math.cos(f / 140) * 40, top: -320, background: '#ffb978', opacity: 0.1, filter: 'blur(160px)' }} />
      </>}
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(130,160,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(130,160,255,.07) 1px, transparent 1px)', backgroundSize: '80px 80px', backgroundPosition: `0 ${(f * 0.4) % 80}px`, opacity: plate ? 0.45 : 1, maskImage: 'radial-gradient(60% 60% at 50% 55%, #000, transparent 80%)', WebkitMaskImage: 'radial-gradient(60% 60% at 50% 55%, #000, transparent 80%)' }} />
      <div style={{ position: 'absolute', width: 900, height: 900, borderRadius: '50%', left: -200 + Math.sin(f / 90) * 60, top: -300, background: glow, opacity: plate ? 0.12 : 0.18, filter: 'blur(140px)' }} />
      <div style={{ position: 'absolute', width: 800, height: 800, borderRadius: '50%', right: -260, bottom: -340 + Math.cos(f / 110) * 50, background: C.royal, opacity: plate ? 0.12 : 0.2, filter: 'blur(140px)' }} />
      {Array.from({ length: plate ? 22 : 46 }, (_, i) => {
        const x = random(`px${i}`) * 1920, y = (random(`py${i}`) * 1080 - f * (0.2 + random(`ps${i}`) * 0.5) + 1080 * 4) % 1080
        const r = 1 + random(`pr${i}`) * 2.2
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: i % 3 ? C.soft : C.cyan, opacity: 0.25 + random(`po${i}`) * 0.45, boxShadow: `0 0 ${r * 4}px ${C.cyan}` }} />
      })}
      <AbsoluteFill style={{ background: 'radial-gradient(120% 120% at 50% 50%, transparent 55%, rgba(3,5,18,.75) 100%)' }} />
    </AbsoluteFill>
  )
}

/**
 * Footage with a light brand grade: natural colours and skin tones kept, a thin navy / blue → violet veil,
 * slow camera push. `src` shows an image instead (a still from the website), animated the same way.
 * A clip shorter than its slot is slowed down to fill it (FOOTAGE_LENGTHS, written by scripts/fetch-media.mjs).
 */
const NATURAL = 'contrast(1.04) brightness(.97) saturate(1.04)'
export const Graded: React.FC<{ clip?: string; src?: string; style?: React.CSSProperties; zoom?: [number, number]; dur?: number; opacity?: number; x?: number; still?: boolean }> = ({ clip, src, style, zoom = [1.04, 1.14], dur = 150, opacity = 1, x = 0, still = false }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const k = interpolate(f, [0, dur], zoom, clamp)
  const len = clip ? FOOTAGE_LENGTHS[clip] : undefined
  const rate = len ? Math.min(1, Math.max(0.5, (len * fps - 3) / dur)) : 1
  const img = src ?? (still && clip ? `footage/${clip}.jpg` : undefined)
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity, ...style }}>
      {/* still = the clip's poster frame (used once a clip is in the background: far less memory than decoding it) */}
      {img
        ? <Img src={staticFile(img)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${still && !src ? zoom[1] : k}) translateX(${x * (k - 1) * 100}px)`, filter: NATURAL }} />
        : <OffthreadVideo src={staticFile(`footage/${clip}.mp4`)} muted playbackRate={rate} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${k}) translateX(${x * (k - 1) * 100}px)`, filter: NATURAL }} />}
      <div style={{ position: 'absolute', inset: 0, background: C.night, opacity: 0.12, mixBlendMode: 'multiply' }} />
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(120deg, ${C.royal}, ${C.violet})`, opacity: 0.16, mixBlendMode: 'soft-light' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(95% 95% at 50% 45%, transparent 50%, rgba(5,8,22,.5) 100%)' }} />
    </div>
  )
}

/** Glass panel with HUD corner brackets; children render inside (footage, screenshots…). */
export const GlassFrame: React.FC<{ x: number; y: number; w: number; h: number; label?: string; sub?: string; color?: string; appear?: number; children?: React.ReactNode; tilt?: number }> = ({ x, y, w, h, label, sub, color = C.cyan, appear = 0, children, tilt = 0 }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const p = spring({ frame: f - appear, fps, config: { damping: 200, mass: 0.8 } })
  const br = (pos: React.CSSProperties) => <div style={{ position: 'absolute', width: 26, height: 26, borderColor: color, borderStyle: 'solid', borderWidth: 0, ...pos }} />
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.94 + p * 0.06}) rotate(${tilt * (1 - p)}deg)` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', border: '1px solid rgba(255,255,255,.16)', background: 'rgba(255,255,255,.05)', boxShadow: '0 40px 90px -30px rgba(0,0,0,.8)' }}>{children}</div>
      {br({ left: -10, top: -10, borderLeftWidth: 2, borderTopWidth: 2, borderTopLeftRadius: 8 })}
      {br({ right: -10, top: -10, borderRightWidth: 2, borderTopWidth: 2, borderTopRightRadius: 8 })}
      {br({ left: -10, bottom: -10, borderLeftWidth: 2, borderBottomWidth: 2, borderBottomLeftRadius: 8 })}
      {br({ right: -10, bottom: -10, borderRightWidth: 2, borderBottomWidth: 2, borderBottomRightRadius: 8 })}
      {label && <div style={{ position: 'absolute', left: 18, bottom: 18, padding: '10px 16px', borderRadius: 14, background: 'rgba(12,17,36,.62)', border: '1px solid rgba(255,255,255,.16)', backdropFilter: 'blur(14px)', fontFamily, color: '#fff' }}>
        <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '.18em', color, textTransform: 'uppercase' }}>{label}</div>
        {sub && <div style={{ fontSize: 19, fontWeight: 600, marginTop: 4, color: 'rgba(255,255,255,.86)' }}>{sub}</div>}
      </div>}
    </div>
  )
}

/** Thin HUD data lines with ticks and live-looking (deterministic) readouts. */
export const Hud: React.FC<{ top?: number; text?: string; appear?: number }> = ({ top = 70, text = 'TEKMEN · NETWORK', appear = 0 }) => {
  const f = useCurrentFrame()
  const o = fade(f, appear, appear + 25)
  const w = fade(f, appear, appear + 50, 0, 1, Easing.inOut(Easing.cubic))
  const num = (Math.floor(f * 7.3) % 9000 + 1000).toString()
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, top, height: 28, opacity: o, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 14, color: 'rgba(191,233,255,.7)', letterSpacing: '.14em' }}>
      <div style={{ position: 'absolute', left: 0, top: 13, height: 1, width: `${w * 100}%`, background: `linear-gradient(90deg, ${C.cyan}, rgba(92,214,242,0))` }} />
      {Array.from({ length: 24 }, (_, i) => <div key={i} style={{ position: 'absolute', left: `${i * 4.2}%`, top: 9, width: 1, height: i % 4 ? 5 : 9, background: 'rgba(92,214,242,.5)', opacity: w > i / 24 ? 1 : 0 }} />)}
      <div style={{ position: 'absolute', left: 0, top: -14 }}>{text}</div>
      <div style={{ position: 'absolute', right: 0, top: -14 }}>04.16°N 09.24°E · {num}</div>
    </div>
  )
}

const CODE = ['const network = connect(people)', 'await build({ problem, people })', 'if (idea.solves(problem)) ship()', 'team.push(new Techman())', 'ecosystem.pillars.length === 4', 'export default revolution', 'for (const node of nodes) link(node)', 'impact += technology * people']
/** Faint columns of code drifting upward (high-tech texture, never the focus). */
export const CodeStream: React.FC<{ x: number; opacity?: number }> = ({ x, opacity = 0.16 }) => {
  const f = useCurrentFrame()
  return (
    <div style={{ position: 'absolute', left: x, top: 0, bottom: 0, width: 420, overflow: 'hidden', opacity, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 17, lineHeight: '30px', color: C.soft, maskImage: 'linear-gradient(transparent, #000 25%, #000 75%, transparent)', WebkitMaskImage: 'linear-gradient(transparent, #000 25%, #000 75%, transparent)' }}>
      <div style={{ transform: `translateY(${-(f * 1.2) % 240}px)` }}>
        {Array.from({ length: 48 }, (_, i) => <div key={i} style={{ whiteSpace: 'nowrap', opacity: 0.4 + random(`c${i}`) * 0.6 }}>{CODE[i % CODE.length]}</div>)}
      </div>
    </div>
  )
}

/** Words rise out of a blur, one after another. `grad` = indexes of words painted with the gradient. */
export const Kinetic: React.FC<{ text: string; at: number; size?: number; grad?: number[]; style?: React.CSSProperties; weight?: number; out?: number }> = ({ text, at, size = 84, grad = [], style, weight = 800, out }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const words = text.split(' ')
  const exit = out !== undefined ? fade(f, out, out + 14, 1, 0, Easing.in(Easing.cubic)) : 1
  return (
    <div style={{ fontFamily, fontWeight: weight, fontSize: size, lineHeight: 1.04, letterSpacing: '-0.035em', color: '#fff', textAlign: 'center', textWrap: 'balance', opacity: exit, ...style }}>
      {words.map((w, i) => {
        const p = spring({ frame: f - at - i * 4, fps, config: { damping: 200, mass: 0.7 } })
        const g = grad.includes(i)
        return <span key={i} style={{ display: 'inline-block', marginRight: size * 0.24, opacity: p, transform: `translateY(${(1 - p) * 60}%) rotateX(${(1 - p) * -55}deg)`, filter: `blur(${(1 - p) * 8}px)`, ...(g ? { backgroundImage: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } : {}) }}>{w}</span>
      })}
    </div>
  )
}

/** Diagonal band of light crossing the frame. */
export const LightSweep: React.FC<{ at: number; dur?: number }> = ({ at, dur = 40 }) => {
  const f = useCurrentFrame()
  const p = interpolate(f, [at, at + dur], [-0.4, 1.4], clamp)
  if (f < at || f > at + dur) return null
  return <AbsoluteFill style={{ pointerEvents: 'none', background: `linear-gradient(105deg, transparent ${p * 100 - 12}%, rgba(191,233,255,.16) ${p * 100}%, transparent ${p * 100 + 12}%)`, mixBlendMode: 'screen' }} />
}

export type Node = { x: number; y: number; t: number; color?: string; r?: number }
/** Node network: every node and edge has an appearance frame; lines grow from their origin node. */
export const Network: React.FC<{ nodes: Node[]; edges: [number, number][]; pulse?: boolean; scale?: number }> = ({ nodes, edges, pulse = true, scale = 1 }) => {
  const f = useCurrentFrame()
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={6 / scale} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={C.cyan} stopOpacity=".9" /><stop offset="1" stopColor={C.violet} stopOpacity=".8" /></linearGradient>
      </defs>
      {edges.map(([a, b], i) => {
        const A = nodes[a], B = nodes[b]
        const g = fade(f, Math.max(A.t, B.t) - 14, Math.max(A.t, B.t) + 4, 0, 1, Easing.inOut(Easing.cubic))
        if (g <= 0) return null
        const ex = A.x + (B.x - A.x) * g, ey = A.y + (B.y - A.y) * g
        const k = ((f - B.t) % 60) / 60 // light travelling along the line
        return <g key={i}>
          <line x1={A.x} y1={A.y} x2={ex} y2={ey} stroke="url(#edge)" strokeWidth={1.6 / scale} opacity={0.75} />
          {g >= 1 && pulse && <circle cx={A.x + (B.x - A.x) * k} cy={A.y + (B.y - A.y) * k} r={2.6 / scale} fill="#bfe9ff" opacity={Math.sin(k * Math.PI)} filter="url(#glow)" />}
        </g>
      })}
      {nodes.map((n, i) => {
        const p = fade(f, n.t, n.t + 12, 0, 1, Easing.out(Easing.back(2)))
        if (p <= 0) return null
        const breathe = 1 + 0.15 * Math.sin((f + i * 13) / 9)
        const r = (n.r ?? 6) * p * breathe / scale
        return <g key={i} filter="url(#glow)"><circle cx={n.x} cy={n.y} r={r * 2.6} fill={n.color ?? C.royal} opacity={0.22} /><circle cx={n.x} cy={n.y} r={r} fill={n.color ?? C.soft} /><circle cx={n.x} cy={n.y} r={r * 0.4} fill="#fff" /></g>
      })}
    </svg>
  )
}
