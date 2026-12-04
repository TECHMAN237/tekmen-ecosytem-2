// "One Techman became many": a single node of light that connects to others until it becomes a
// living network. Canvas 2D (sharp at any size, a few KB), deep navy background, blue → violet glow.
// • Starts growing the first time it is on screen, pauses when off screen or the tab is hidden.
// • prefers-reduced-motion: draws the finished network once, no animation.
import { useEffect, useRef } from 'react'

type Props = {
  className?: string
  /** Where the first node sits (0–1 of the width / height). */
  originX?: number
  originY?: number
  /** Number of nodes in the finished network. */
  count?: number
  /** Accessible description; leave empty when the visual is purely decorative. */
  label?: string
  /** Area (0–1) the network grows into, e.g. [0.35, 1] keeps the left side calm for text. */
  spanX?: [number, number]
}

const PALETTE = ['#315FEA', '#7654E8', '#5CD6F2', '#8aa4ff', '#5b7cfa']

function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 } }

type Node = { x: number; y: number; parent: number; extra: number; t: number; color: string; depth: number; phase: number }

function buildNetwork(count: number, ox: number, oy: number, spanX: [number, number]) {
  const rand = rng(2023)
  const pts: { x: number; y: number }[] = [{ x: ox, y: oy }]
  let guard = 0
  while (pts.length < count && guard++ < count * 400) {
    const p = { x: spanX[0] + rand() * (spanX[1] - spanX[0]), y: 0.06 + rand() * 0.88 }
    if (pts.every(q => Math.hypot((q.x - p.x) * 1.6, q.y - p.y) > 0.075)) pts.push(p)
  }
  // Growth order: nearest to the first node first (with a little noise), so it spreads outward.
  const order = pts.slice(1).map(p => ({ p, d: Math.hypot((p.x - ox) * 1.6, p.y - oy) + rand() * 0.08 })).sort((a, b) => a.d - b.d).map(o => o.p)
  const nodes: Node[] = [{ x: ox, y: oy, parent: -1, extra: -1, t: 0, color: '#bfe9ff', depth: 1, phase: 0 }]
  order.forEach((p, i) => {
    const dist = nodes.map((n, j) => ({ j, d: Math.hypot((n.x - p.x) * 1.6, n.y - p.y) })).sort((a, b) => a.d - b.d)
    const parent = dist[0].j
    const extra = dist[1] && dist[1].d < 0.2 && rand() > 0.35 ? dist[1].j : -1
    nodes.push({ x: p.x, y: p.y, parent, extra, t: 1.0 + i * 0.16, color: PALETTE[Math.floor(rand() * PALETTE.length)], depth: 0.4 + rand() * 0.6, phase: rand() * Math.PI * 2 })
  })
  return nodes
}

function glowSprite(color: string, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, color); grd.addColorStop(0.25, color + 'aa'); grd.addColorStop(1, color + '00')
  g.fillStyle = grd; g.fillRect(0, 0, size, size)
  return c
}

export function NetworkVisual({ className = '', originX = 0.5, originY = 0.5, count = 46, label, spanX = [0.04, 0.96] }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const cvs = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = host.current, canvas = cvs.current; if (!el || !canvas) return
    const ctx = canvas.getContext('2d'); if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = buildNetwork(count, originX, originY, [spanX[0], spanX[1]])
    const sprites = new Map<string, HTMLCanvasElement>(); for (const c of [...PALETTE, '#bfe9ff']) sprites.set(c, glowSprite(c))
    const edges: [number, number][] = []; nodes.forEach((n, i) => { if (n.parent >= 0) edges.push([n.parent, i]); if (n.extra >= 0) edges.push([n.extra, i]) })
    const pulses: { e: number; s: number }[] = []
    let w = 0, h = 0, dpr = 1, raf = 0, start = -1, visible = false, last = 0, nextPulse = 0
    let px = 0, py = 0, tx = 0, ty = 0 // pointer parallax (fine pointers only)

    const resize = () => {
      const r = el.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = Math.max(1, r.width); h = Math.max(1, r.height)
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`
      if (reduced || !raf) draw(reduced ? 1e9 : start < 0 ? 0 : (performance.now() - start) / 1000)
    }
    const pos = (n: Node, t: number) => {
      const drift = reduced ? 0 : 0.006
      return { x: (n.x + Math.sin(t * 0.35 + n.phase) * drift) * w + px * 10 * n.depth, y: (n.y + Math.cos(t * 0.3 + n.phase) * drift) * h + py * 8 * n.depth }
    }
    const ease = (v: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3)

    function draw(t: number) {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0); ctx!.clearRect(0, 0, w, h)
      ctx!.globalCompositeOperation = 'lighter'
      const unit = Math.min(w, h)
      // connections: each line grows from the existing node toward the new one
      for (const [a, b] of edges) {
        const na = nodes[a], nb = nodes[b]
        const grow = ease((t - (nb.t - 0.45)) / 0.45); if (grow <= 0) continue
        const A = pos(na, t), B = pos(nb, t)
        const ex = A.x + (B.x - A.x) * grow, ey = A.y + (B.y - A.y) * grow
        const g = ctx!.createLinearGradient(A.x, A.y, ex, ey)
        g.addColorStop(0, 'rgba(92,214,242,0.55)'); g.addColorStop(1, 'rgba(118,84,232,0.45)')
        ctx!.strokeStyle = g; ctx!.lineWidth = Math.max(0.8, unit * 0.0022); ctx!.beginPath(); ctx!.moveTo(A.x, A.y); ctx!.lineTo(ex, ey); ctx!.stroke()
      }
      // light travelling along the connections (only once the network exists)
      for (const p of pulses) {
        const [a, b] = edges[p.e]; const k = (t - p.s) / 1.1; if (k < 0 || k > 1) continue
        const A = pos(nodes[a], t), B = pos(nodes[b], t); const x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k
        const s = unit * 0.05; ctx!.globalAlpha = Math.sin(k * Math.PI); ctx!.drawImage(sprites.get('#bfe9ff')!, x - s / 2, y - s / 2, s, s); ctx!.globalAlpha = 1
      }
      // nodes
      nodes.forEach((n, i) => {
        const appear = i === 0 ? 1 : ease((t - n.t) / 0.5); if (appear <= 0) return
        const P = pos(n, t)
        const breathe = i === 0 ? 1 + 0.18 * Math.sin(t * 2.4) : 1 + 0.08 * Math.sin(t * 1.6 + n.phase)
        const base = (i === 0 ? 0.11 : 0.035 + n.depth * 0.025) * unit
        const s = base * appear * breathe
        ctx!.globalAlpha = i === 0 ? 1 : 0.55 + n.depth * 0.45
        ctx!.drawImage(sprites.get(n.color)!, P.x - s, P.y - s, s * 2, s * 2)
        ctx!.globalAlpha = 1
        ctx!.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.85)'
        ctx!.beginPath(); ctx!.arc(P.x, P.y, Math.max(1.2, (i === 0 ? 0.012 : 0.0045) * unit * appear), 0, Math.PI * 2); ctx!.fill()
      })
      ctx!.globalCompositeOperation = 'source-over'
    }

    function frame(now: number) {
      raf = 0; if (!visible) return
      if (start < 0) start = now
      const t = (now - start) / 1000
      px += (tx - px) * 0.06; py += (ty - py) * 0.06
      const grown = t > nodes[nodes.length - 1].t + 0.6
      if (grown && t > nextPulse && edges.length) { pulses.push({ e: Math.floor(Math.random() * edges.length), s: t }); nextPulse = t + 0.28; while (pulses.length > 14) pulses.shift() }
      if (now - last > 1000 / 45) { draw(t); last = now } // ~45 fps is plenty for ambient motion
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; if (visible && !reduced && !raf) raf = requestAnimationFrame(frame) }, { threshold: 0.05 })
    const onVis = () => { visible = !document.hidden && visible; if (visible && !reduced && !raf) raf = requestAnimationFrame(frame) }
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5 }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()
    if (reduced) draw(1e9); else { io.observe(el); document.addEventListener('visibilitychange', onVis); if (fine) window.addEventListener('pointermove', onMove, { passive: true }) }
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', onMove) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- spanX is compared by value
  }, [count, originX, originY, spanX[0], spanX[1]])

  return (
    <div ref={host} className={`relative overflow-hidden bg-[radial-gradient(120%_90%_at_60%_45%,#16205a_0%,#0c1124_55%,#070a18_100%)] ${className}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <canvas ref={cvs} className="absolute inset-0 block" />
    </div>
  )
}
