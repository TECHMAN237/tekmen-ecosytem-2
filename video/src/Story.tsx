import React from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, getStaticFiles, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Backdrop, C, CodeStream, GRAD, GlassFrame, Graded, Hud, Kinetic, LightSweep, Network, fade, fontFamily, type Node } from './components'
import { DURATION, END_CARD, PILLARS, PROJECTS, SCENES, captions, s } from './timeline'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const at = (k: keyof typeof SCENES) => ({ from: s(SCENES[k][0]), durationInFrames: s(SCENES[k][1] - SCENES[k][0]) })

/* ------------------------------------------------------------------ 0–7 s · Origin */
const Origin: React.FC = () => {
  const f = useCurrentFrame()
  const rings = [0, 1, 2].map(i => { const k = ((f - 10 + i * 22) % 66) / 66; return f < 10 ? null : <div key={i} style={{ position: 'absolute', left: 960, top: 470, width: 40 + k * 260, height: 40 + k * 260, marginLeft: -(20 + k * 130), marginTop: -(20 + k * 130), borderRadius: '50%', border: `1.5px solid ${C.cyan}`, opacity: (1 - k) * 0.6 }} /> })
  return (
    <AbsoluteFill>
      <Backdrop />
      <Graded clip="origin-coding" dur={210} opacity={fade(f, 10, 70, 0, 0.9)} />
      <AbsoluteFill style={{ background: 'radial-gradient(40% 45% at 50% 44%, rgba(12,17,36,.1), rgba(7,10,24,.6))' }} />
      <CodeStream x={1460} opacity={0.12} />
      <Hud text="ORIGIN · 2023 · BUEA, CAMEROON" />
      {rings}
      <Network nodes={[{ x: 960, y: 470, t: 6, r: 13, color: C.cyan }]} edges={[]} />
      <Kinetic text="It started with one." at={12} size={96} grad={[3]} out={98} style={{ position: 'absolute', top: 600, left: 0, right: 0 }} />
      <GlassFrame x={120} y={758} w={640} h={150} appear={106} color={C.cyan}>
        {/* his real photo: the footage behind is ambience (a stock actor), not Zali Steeve */}
        <Img src={staticFile('founder.jpg')} style={{ position: 'absolute', left: 24, top: 24, width: 102, height: 102, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%', border: `2px solid ${C.cyan}` }} />
        <div style={{ position: 'absolute', inset: 0, padding: '26px 30px 26px 150px', fontFamily, color: '#fff' }}>
          <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '.2em', color: C.cyan }}>THE FIRST TECHMAN</div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-.02em', marginTop: 6 }}>Zali Steeve</div>
          <div style={{ fontSize: 18, color: 'rgba(255,255,255,.7)', marginTop: 2 }}>Founder & CEO · Buea, Cameroon</div>
        </div>
      </GlassFrame>
      <Kinetic text="What if technology could solve the problems around us?" at={150} size={54} grad={[2]} weight={700} style={{ position: 'absolute', top: 610, left: 260, right: 260 }} />
      <LightSweep at={176} />
    </AbsoluteFill>
  )
}

/* ------------------------------------------------------------------ 7–15 s · Many */
const ROLES = [
  { clip: 'designer', label: 'Designer', x: 150, y: 110, nx: 760, ny: 420, t: 18 },
  { clip: 'engineer', label: 'Engineer', x: 1150, y: 110, nx: 1160, ny: 420, t: 66 },
  { clip: 'developer', label: 'Developer', x: 150, y: 610, nx: 760, ny: 660, t: 114 },
  { clip: 'strategist', label: 'Builder', x: 1150, y: 610, nx: 1160, ny: 660, t: 162 },
]
const Many: React.FC = () => {
  const f = useCurrentFrame()
  const extra: Node[] = Array.from({ length: 26 }, (_, i) => ({ x: 380 + random(`mx${i}`) * 1160, y: 140 + random(`my${i}`) * 800, t: 150 + i * 2, r: 3 + random(`mr${i}`) * 2 }))
  const nodes: Node[] = [{ x: 960, y: 540, t: 0, r: 12, color: C.cyan }, ...ROLES.map(r => ({ x: r.nx, y: r.ny, t: r.t, r: 8 })), ...extra]
  const edges: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], ...extra.map((n, i) => { const near = [1, 2, 3, 4].sort((a, b) => Math.hypot(nodes[a].x - n.x, nodes[a].y - n.y) - Math.hypot(nodes[b].x - n.x, nodes[b].y - n.y))[0]; return [near, 5 + i] as [number, number] })]
  const dim = fade(f, 156, 176, 1, 0.28)
  return (
    <AbsoluteFill>
      <Backdrop glow={C.royal} />
      <Hud text="ONE TECHMAN → MANY" />
      <AbsoluteFill style={{ opacity: dim }}>
        <Network nodes={nodes} edges={edges} />
        {ROLES.map((r, i) => {
          // only the newest role's clip plays; earlier ones hold on their poster frame (memory-friendly)
          const live = f < (ROLES[i + 1]?.t ?? 240) + 12
          return (
            <GlassFrame key={r.clip} x={r.x} y={r.y} w={620} h={360} appear={r.t} label={r.label} color={C.cyan} tilt={r.x < 900 ? -3 : 3}>
              {live ? <Sequence from={r.t} layout="none"><Graded clip={r.clip} dur={150} /></Sequence> : <Graded clip={r.clip} still />}
            </GlassFrame>
          )
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(45% 30% at 50% 50%, rgba(7,10,24,.75), transparent)', opacity: 1 - dim + 0.28 }} />
      <Kinetic text="One Techman became many." at={164} size={118} grad={[3]} style={{ position: 'absolute', top: 470, left: 0, right: 0 }} />
    </AbsoluteFill>
  )
}

/* ------------------------------------------------------------- 15–24 s · Ecosystem */
const Ecosystem: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const conv = interpolate(f, [0, 95], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) })
  const spin = f * 0.004
  const ring: Node[] = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2 + spin
    const sx = 160 + random(`ex${i}`) * 1600, sy = 120 + random(`ey${i}`) * 840
    const tx = 960 + Math.cos(a) * 250, ty = 470 + Math.sin(a) * 250
    return { x: sx + (tx - sx) * conv, y: sy + (ty - sy) * conv, t: i * 1.5, r: 4 + (i % 4 === 0 ? 3 : 0), color: i % 4 === 0 ? C.cyan : C.soft }
  })
  const edges: [number, number][] = ring.map((_, i) => [i, (i + 1) % ring.length] as [number, number])
  const logo = spring({ frame: f - 96, fps, config: { damping: 14, mass: 0.9 } })
  return (
    <AbsoluteFill>
      <Backdrop />
      <Hud text="ECOSYSTEM · FOUR PILLARS · ONE VISION" />
      <Network nodes={ring} edges={edges} />
      <Kinetic text="Different skills. One vision." at={6} size={88} grad={[2, 3]} out={92} style={{ position: 'absolute', top: 120, left: 0, right: 0 }} />
      <div style={{ position: 'absolute', left: 960 - 150, top: 470 - 150, width: 300, height: 300, borderRadius: '50%', opacity: logo, transform: `scale(${0.6 + logo * 0.4})`, boxShadow: `0 0 120px 30px rgba(118,84,232,${0.45 * logo})`, background: 'radial-gradient(circle, rgba(49,95,234,.25), transparent 70%)' }}>
        <Img src={staticFile('logo.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
      <Kinetic text="TEKMEN Revolution" at={118} size={104} grad={[1]} style={{ position: 'absolute', top: 760, left: 0, right: 0 }} />
      <LightSweep at={150} dur={46} />
    </AbsoluteFill>
  )
}

/* --------------------------------------------------------------- 24–40 s · Pillars */
const Pillars: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const t = 24 + f / fps
  const activeIdx = Math.max(0, PILLARS.findIndex(p => t >= p.start && t < p.end))
  const active = PILLARS[activeIdx]
  const cx = 1480, cy = 500, R = 235, rot = f * 0.0035
  const pos = PILLARS.map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 2 + rot; return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R } })
  return (
    <AbsoluteFill>
      <Backdrop glow={active.color} />
      <Hud text={`PILLAR 0${activeIdx + 1} / 04 · ${active.focus.toUpperCase()}`} />
      {PILLARS.map(p => {
        const from = s(p.start - 24), dur = s(p.end - p.start)
        return (
          <Sequence key={p.key} from={from} durationInFrames={dur} layout="none">
            <GlassFrame x={100} y={170} w={1010} h={620} appear={0} label={p.name} sub={p.line} color={p.color}>
              <Graded clip={p.clip} dur={dur} />
            </GlassFrame>
          </Sequence>
        )
      })}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {pos.map((q, i) => <line key={i} x1={cx} y1={cy} x2={q.x} y2={q.y} stroke={PILLARS[i].color} strokeOpacity={i === activeIdx ? 0.9 : 0.3} strokeWidth={i === activeIdx ? 2.4 : 1.2} strokeDasharray="4 7" strokeDashoffset={-f * 0.8} />)}
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(138,164,255,.18)" strokeWidth={1} />
      </svg>
      <div style={{ position: 'absolute', left: cx - 70, top: cy - 70, width: 140, height: 140, borderRadius: '50%', background: 'radial-gradient(circle, rgba(49,95,234,.35), rgba(12,17,36,.9))', border: '1px solid rgba(255,255,255,.2)', boxShadow: '0 0 60px rgba(118,84,232,.5)' }}>
        <Img src={staticFile('logo.png')} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 18 }} />
      </div>
      {PILLARS.map((p, i) => {
        const on = i === activeIdx
        const k = spring({ frame: f - s(p.start - 24), fps, config: { damping: 200 } })
        return <div key={p.key} style={{ position: 'absolute', left: pos[i].x, top: pos[i].y, transform: `translate(-50%,-50%) scale(${on ? 1 + 0.12 * k : 0.92})`, padding: '12px 18px', borderRadius: 16, fontFamily, whiteSpace: 'nowrap', background: on ? 'rgba(12,17,36,.85)' : 'rgba(255,255,255,.06)', border: `1px solid ${on ? p.color : 'rgba(255,255,255,.16)'}`, boxShadow: on ? `0 0 40px ${p.color}66` : 'none', color: '#fff' }}>
          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.16em', color: p.color }}>{p.focus.toUpperCase()}</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>{p.name.replace('TEKMEN ', '')}</div>
        </div>
      })}
      <div style={{ position: 'absolute', left: 1200, right: 80, top: 810, fontFamily, color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: '-.02em' }}>{active.name}</div>
      </div>
    </AbsoluteFill>
  )
}

/* -------------------------------------------------------------- 40–50 s · Projects */
const Projects: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const each = 60
  return (
    <AbsoluteFill>
      <Backdrop glow={C.royal} />
      <CodeStream x={60} opacity={0.1} />
      <CodeStream x={1460} opacity={0.1} />
      <Hud text="PROJECTS · BUILT ACROSS THE ECOSYSTEM" />
      <Kinetic text="Technology that matters." at={6} size={70} grad={[2]} style={{ position: 'absolute', top: 108, left: 0, right: 0 }} />
      {PROJECTS.map((p, i) => {
        const from = i * each
        const local = f - from
        if (local < -2 || local > each + 14) return null
        const inP = spring({ frame: local, fps, config: { damping: 200 } })
        const outP = fade(local, each - 6, each + 10, 0, 1, Easing.in(Easing.cubic))
        return (
          <div key={p.name} style={{ position: 'absolute', inset: 0, opacity: inP * (1 - outP), transform: `translateX(${(1 - inP) * 120 - outP * 160}px)` }}>
            <GlassFrame x={330} y={230} w={1260} h={690} appear={from} label={p.name} sub={p.tag} color={C.cyan}>
              <Img src={staticFile(p.image)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', transform: `translateY(${-local * 0.25}px) scale(1.04)` }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(12,17,36,0) 55%, rgba(12,17,36,.75))' }} />
            </GlassFrame>
            <div style={{ position: 'absolute', right: 350, top: 252, padding: '9px 16px', borderRadius: 999, fontFamily, fontSize: 17, fontWeight: 700, color: '#0c1124', background: C.cyan, boxShadow: `0 0 30px ${C.cyan}88` }}>{p.status}</div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

/* ------------------------------------------------------------------ 50–60 s · Join */
// Simplified Africa outline (lon, lat), hand-drawn for this video. Buea is the origin of the network.
const AFRICA: [number, number][] = [[-5.8, 35.8], [3, 36.8], [10.2, 37.2], [11.1, 33.2], [20, 32], [25, 31.6], [32.5, 31.3], [34.5, 28], [37.2, 21], [39.5, 15.5], [43.2, 11.6], [51.3, 11.8], [49.8, 7], [45.3, 2], [41, -2], [39.3, -6.8], [40.5, -11], [40.8, -15], [35.5, -22], [32.6, -26], [31, -29.9], [25.6, -34], [20, -34.8], [18.4, -34.2], [14.5, -22.9], [13.2, -12], [12.2, -6], [9.4, 0.4], [9.7, 4], [6, 4.3], [3.4, 6.4], [-0.2, 5.6], [-4, 5.3], [-10.8, 6.3], [-13.2, 8.5], [-15, 11], [-17.4, 14.7], [-16.5, 19.5], [-17, 21], [-13.2, 27.6], [-9.6, 30.4], [-6.8, 34]]
const MADAGASCAR: [number, number][] = [[49.3, -12], [50.5, -15.5], [47.1, -24.9], [44, -24.5], [43.3, -22], [44.3, -17], [46.3, -15.7]]
const AFRICA_CITIES: [number, number][] = [[3.4, 6.5], [-4.0, 5.3], [-17.4, 14.7], [-0.2, 5.6], [15.3, -4.3], [36.8, -1.3], [38.7, 9.0], [31.2, 30.0], [-7.6, 33.6], [28.0, -26.2], [18.4, -33.9], [11.5, 3.9], [30.1, -1.9], [39.3, -6.8], [13.2, -8.8], [10.2, 36.8], [32.5, 15.6], [28.3, -15.4]]
const WORLD: [number, number][] = [[2.35, 48.85], [-0.1, 51.5], [-74, 40.7], [-46.6, -23.5], [55.3, 25.2], [72.9, 19.1], [116.4, 39.9], [139.7, 35.7], [151.2, -33.9], [-79.4, 43.7], [13.4, 52.5], [103.8, 1.35], [-99.1, 19.4], [77.6, 12.9]]
const BUEA = { lon: 9.24, lat: 4.16, x: 875, y: 505 }, K = 11
const proj = ([lon, lat]: [number, number]) => ({ x: (lon - BUEA.lon) * K, y: -(lat - BUEA.lat) * K })

const Join: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig()
  const zoom = interpolate(f, [96, 168], [1, 0.42], { ...clamp, easing: Easing.inOut(Easing.cubic) })
  const draw = fade(f, 0, 64, 0, 1, Easing.inOut(Easing.cubic))
  const path = (pts: [number, number][]) => pts.map((p, i) => { const q = proj(p); return `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}` }).join(' ') + 'Z'
  const arc = (to: { x: number; y: number }) => { const mx = to.x / 2, my = to.y / 2 - Math.hypot(to.x, to.y) * 0.25; return `M0,0 Q${mx.toFixed(1)},${my.toFixed(1)} ${to.x.toFixed(1)},${to.y.toFixed(1)}` }
  const card = spring({ frame: f - 166, fps, config: { damping: 200 } })
  const sc = 1 / zoom
  return (
    <AbsoluteFill>
      <Backdrop />
      <Hud text="THE NETWORK · AFRICA → THE WORLD" />
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs><filter id="jglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={5 * sc} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        <g transform={`translate(${BUEA.x} ${BUEA.y}) scale(${zoom})`}>
          {[path(AFRICA), path(MADAGASCAR)].map((d, i) => <path key={i} d={d} fill="rgba(49,95,234,.08)" stroke="rgba(138,164,255,.75)" strokeWidth={1.6 * sc} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />)}
          {AFRICA_CITIES.map((c, i) => { const q = proj(c), t = 26 + i * 3.6, g = fade(f, t, t + 18); return g > 0 && <g key={i}><path d={arc(q)} fill="none" stroke={C.cyan} strokeOpacity={0.55} strokeWidth={1.3 * sc} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g} /><circle cx={q.x} cy={q.y} r={4 * sc * g} fill={C.soft} filter="url(#jglow)" /></g> })}
          {WORLD.map((c, i) => { const q = proj(c), t = 112 + i * 3.2, g = fade(f, t, t + 22); return g > 0 && <g key={i}><path d={arc(q)} fill="none" stroke={C.violet} strokeOpacity={0.6} strokeWidth={1.4 * sc} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - g} /><circle cx={q.x} cy={q.y} r={5 * sc * g} fill={C.cyan} filter="url(#jglow)" /></g> })}
          <circle cx={0} cy={0} r={(9 + 3 * Math.sin(f / 5)) * sc} fill={C.cyan} filter="url(#jglow)" />
          <circle cx={0} cy={0} r={(20 + ((f % 40) / 40) * 40) * sc} fill="none" stroke={C.cyan} strokeOpacity={1 - (f % 40) / 40} strokeWidth={1.5 * sc} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: BUEA.x + 18, top: BUEA.y - 14, fontFamily, fontSize: 18, fontWeight: 700, color: C.cyan, letterSpacing: '.12em', opacity: fade(f, 14, 30) * fade(f, 96, 112, 1, 0) }}>BUEA · CAMEROON</div>
      <Kinetic text="This is only the beginning." at={6} size={70} grad={[3, 4]} out={92} style={{ position: 'absolute', top: 430, left: 70, width: 520, textAlign: 'left' }} />
      <Kinetic text="The revolution is coming, and it's built by people like you." at={100} size={52} grad={[1, 2]} weight={700} out={160} style={{ position: 'absolute', top: 880, left: 160, right: 160 }} />
      {/* end card */}
      <AbsoluteFill style={{ opacity: card, background: 'radial-gradient(70% 70% at 50% 42%, rgba(12,17,36,.82), rgba(7,10,24,.96))' }}>
        <div style={{ position: 'absolute', left: 960 - 85, top: 150, width: 170, height: 170, transform: `scale(${0.8 + card * 0.2})`, filter: 'drop-shadow(0 0 40px rgba(118,84,232,.7))' }}><Img src={staticFile('logo.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></div>
        <Kinetic text="Join TEKMEN Community" at={176} size={104} grad={[1, 2]} style={{ position: 'absolute', top: 360, left: 0, right: 0 }} />
        <div style={{ position: 'absolute', top: 500, left: 0, right: 0, textAlign: 'center', fontFamily, fontSize: 30, fontWeight: 600, color: 'rgba(255,255,255,.78)', opacity: fade(f, 196, 214) }}>One Techman became many. Together, we are building a revolution.</div>
        <div style={{ position: 'absolute', top: 590, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 28, opacity: fade(f, 208, 226) }}>
          {[END_CARD.site, END_CARD.email].map(t => <div key={t} style={{ padding: '14px 26px', borderRadius: 999, border: '1px solid rgba(255,255,255,.22)', background: 'rgba(255,255,255,.06)', fontFamily, fontSize: 28, fontWeight: 700, color: '#fff' }}>{t}</div>)}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 690, height: 2, margin: '0 auto', width: `${fade(f, 210, 260) * 520}px`, background: GRAD }} />
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/* ------------------------------------------------------------------------ the film */
export const Story: React.FC = () => {
  const { fps } = useVideoConfig()
  // Voice-over (optional): one file per caption cue, public/vo/cue-01.wav… (scripts/voiceover.mjs).
  const vo = new Set(getStaticFiles().map(f => f.name.replace(/\\/g, '/')).filter(n => /^vo\/cue-\d+\.wav$/.test(n)))
  const cue = (i: number) => `vo/cue-${String(i + 1).padStart(2, '0')}.wav`
  const hasVo = vo.size > 0
  const total = DURATION * fps
  const music = (f: number) => interpolate(f, [0, 30, total - 45, total - 2], [0, hasVo ? 0.45 : 0.8, hasVo ? 0.5 : 0.85, 0], clamp)
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Sequence {...at('origin')}><Origin /></Sequence>
      <Sequence {...at('many')}><Many /></Sequence>
      <Sequence {...at('ecosystem')}><Ecosystem /></Sequence>
      <Sequence {...at('pillars')}><Pillars /></Sequence>
      <Sequence {...at('projects')}><Projects /></Sequence>
      <Sequence {...at('join')}><Join /></Sequence>
      <Audio src={staticFile('music.mp3')} volume={music} />
      {captions.map((c, i) => vo.has(cue(i)) && <Sequence key={i} from={s(c.start)} layout="none"><Audio src={staticFile(cue(i))} /></Sequence>)}
    </AbsoluteFill>
  )
}
