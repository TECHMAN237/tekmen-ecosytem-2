// WebGL hero: a living network sphere in the TEKMEN colours (Innovation Solutions' "technology core").
// Loaded lazily so three.js never blocks the first paint. Pauses when off-screen or the tab is hidden,
// renders one still frame under prefers-reduced-motion, and caps pixel ratio for low-power devices.
import { useEffect, useRef } from 'react'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, SphereGeometry, Sprite, SpriteMaterial,
  TorusGeometry, Vector3, WebGLRenderer,
} from 'three'

const BRAND = ['#315FEA', '#7654E8', '#5CD6F2', '#8aa4ff']

function glowTexture(inner: string, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, inner); grd.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)')); grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd; g.fillRect(0, 0, size, size)
  return new CanvasTexture(c)
}

export default function HeroScene({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current; if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 767px)').matches
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return } // no WebGL: CSS glow fallback stays
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75))
    renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block'

    const scene = new Scene()
    const camera = new PerspectiveCamera(38, 1, 0.1, 100); camera.position.set(0, 0, 12.2)
    const world = new Group(); scene.add(world)
    const core = new Group(); world.add(core)
    const disposables: { dispose(): void }[] = []
    const track = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x }

    // --- network sphere: Fibonacci-distributed nodes + links to nearest neighbours
    const N = small ? 220 : 380, R = 2.35
    const pts: Vector3[] = []
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i
      pts.push(new Vector3(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R))
    }
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3)
    pts.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); const c = new Color(BRAND[i % 4]); col.set([c.r, c.g, c.b], i * 3) })
    const nodeGeo = track(new BufferGeometry()); nodeGeo.setAttribute('position', new BufferAttribute(pos, 3)); nodeGeo.setAttribute('color', new BufferAttribute(col, 3))
    const dot = track(glowTexture('rgba(255,255,255,1)', 64))
    const nodes = new Points(nodeGeo, track(new PointsMaterial({ size: 0.16, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending })))
    core.add(nodes)

    const edges: [number, number][] = []
    for (let i = 0; i < N; i++) {
      const d = pts.map((p, j) => [j, p.distanceToSquared(pts[i])] as const).filter(([j]) => j > i).sort((a, b) => a[1] - b[1]).slice(0, 2)
      for (const [j, dist] of d) if (dist < 0.55) edges.push([i, j])
    }
    const lp = new Float32Array(edges.length * 6), lc = new Float32Array(edges.length * 6)
    edges.forEach(([a, b], k) => {
      lp.set([pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z], k * 6)
      const c = new Color(BRAND[k % 3]); lc.set([c.r, c.g, c.b, c.r, c.g, c.b], k * 6)
    })
    const lineGeo = track(new BufferGeometry()); lineGeo.setAttribute('position', new BufferAttribute(lp, 3)); lineGeo.setAttribute('color', new BufferAttribute(lc, 3))
    core.add(new LineSegments(lineGeo, track(new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false }))))

    // --- glowing inner core
    const coreMesh = new Mesh(track(new SphereGeometry(0.95, 48, 48)), track(new MeshBasicMaterial({ color: '#2a2f8f', transparent: true, opacity: 0.55 })))
    core.add(coreMesh)
    const halo = new Sprite(track(new SpriteMaterial({ map: track(glowTexture('rgba(118,84,232,0.9)')), blending: AdditiveBlending, depthWrite: false, transparent: true })))
    halo.scale.set(6.5, 6.5, 1); world.add(halo)

    // --- data pulses travelling along random links
    const P = small ? 14 : 26
    const pulsePos = new Float32Array(P * 3)
    const pulseGeo = track(new BufferGeometry()); pulseGeo.setAttribute('position', new BufferAttribute(pulsePos, 3))
    core.add(new Points(pulseGeo, track(new PointsMaterial({ size: 0.32, map: dot, color: '#bff3ff', transparent: true, depthWrite: false, blending: AdditiveBlending }))))
    const pulses = Array.from({ length: P }, () => ({ e: (Math.random() * edges.length) | 0, t: Math.random(), s: 0.6 + Math.random() * 0.9 }))

    // --- orbit rings with a satellite each (the four pillar colours)
    const rings: { g: Group; sat: Mesh; speed: number; r: number }[] = []
    ;[[3.25, 1.2, 0.3, 0], [3.7, -0.4, 1.1, 1], [4.15, 0.6, -0.9, 2], [4.6, -1.1, -0.2, 3]].forEach(([r, rx, ry, ci], i) => {
      const g = new Group(); g.rotation.set(rx, ry, 0)
      g.add(new Mesh(track(new TorusGeometry(r, 0.006, 8, 220)), track(new MeshBasicMaterial({ color: BRAND[ci], transparent: true, opacity: 0.35 }))))
      const sat = new Mesh(track(new SphereGeometry(0.09, 16, 16)), track(new MeshBasicMaterial({ color: BRAND[ci] })))
      const satGlow = new Sprite(track(new SpriteMaterial({ map: dot, color: BRAND[ci], blending: AdditiveBlending, transparent: true, depthWrite: false })))
      satGlow.scale.set(0.7, 0.7, 1); sat.add(satGlow)
      g.add(sat); world.add(g); rings.push({ g, sat, speed: 0.25 + i * 0.08, r })
    })

    // --- distant particles for depth
    const S = small ? 260 : 520, starPos = new Float32Array(S * 3)
    for (let i = 0; i < S; i++) { const v = new Vector3().randomDirection().multiplyScalar(7 + Math.random() * 9); starPos.set([v.x, v.y, v.z], i * 3) }
    const starGeo = track(new BufferGeometry()); starGeo.setAttribute('position', new BufferAttribute(starPos, 3))
    const stars = new Points(starGeo, track(new PointsMaterial({ size: 0.05, color: '#9fb3ff', transparent: true, opacity: 0.7, depthWrite: false })))
    scene.add(stars)

    // --- interaction: eased mouse follow + scroll-driven turn
    let mx = 0, my = 0, cx = 0, cy = 0, scroll = 0
    const onMove = (e: PointerEvent) => { mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2 }
    const onScroll = () => { scroll = Math.min(window.scrollY / window.innerHeight, 1.5) }
    window.addEventListener('pointermove', onMove, { passive: true }); window.addEventListener('scroll', onScroll, { passive: true })

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    let visible = true, raf = 0, last = performance.now(), time = 0, intro = reduced ? 1 : 0
    const tmp = new Vector3()
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt
      intro = Math.min(1, intro + dt * 0.7)
      const ease = 1 - Math.pow(1 - intro, 3)
      world.scale.setScalar(0.6 + 0.4 * ease)
      cx += (mx - cx) * 0.04; cy += (my - cy) * 0.04
      core.rotation.y += dt * (0.12 + scroll * 0.5)
      core.rotation.x = 0.25 + cy * 0.25
      world.rotation.y = cx * 0.35; world.rotation.x = cy * 0.12 + scroll * 0.25
      world.position.y = scroll * 1.2
      stars.rotation.y += dt * 0.01
      coreMesh.scale.setScalar(1 + Math.sin(time * 1.6) * 0.04)
      for (const ring of rings) { const a = time * ring.speed; ring.sat.position.set(Math.cos(a) * ring.r, Math.sin(a) * ring.r, 0) }
      pulses.forEach((p, i) => {
        p.t += dt * p.s; if (p.t > 1) { p.t = 0; p.e = (Math.random() * edges.length) | 0 }
        const [a, b] = edges[p.e]; tmp.lerpVectors(pts[a], pts[b], p.t); pulsePos.set([tmp.x, tmp.y, tmp.z], i * 3)
      })
      pulseGeo.attributes.position.needsUpdate = true
      renderer.render(scene, camera)
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(frame)
      else raf = 0
    }
    const start = () => { if (!raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() }, { threshold: 0 }); io.observe(el)
    const onVis = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', onVis)
    if (reduced) frame(performance.now()); else start()

    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect()
      window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVis)
      disposables.forEach(d => d.dispose()); renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  return <div ref={host} className={className} aria-hidden />
}
