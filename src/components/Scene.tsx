import { useEffect, useRef } from 'react'
import { AVATARS } from '../data/collect'
import { FACTS, LAYERS, MAX_SCORE, PX_PER_POINT } from '../data/world'
import { rng } from '../game/daily'
import { setMusicDepth } from '../game/sound'
import { drawSprite, spriteSize } from './sprite'

interface Props {
  /** Cílová hloubka v bodech. */
  depth: number
  avatar: string
  /** Kde na obrazovce (0–1) má být sonda. */
  anchor?: number
  /** Vodorovná pozice sondy (0–1). */
  probeX?: number
  reduceMotion?: boolean
}

interface Deco {
  x: number
  y: number
  text: string
  size: number
  alpha: number
  drift: number
  ink: string
}

interface Bug {
  y: number
  x: number
  speed: number
  dir: 1 | -1
  scale: number
  ink: string
}

const WORLD_BOTTOM = MAX_SCORE * PX_PER_POINT + 400
const BUG_SPRITE = {
  rows: ['..K....K..', '...K..K...', '..CCCCCC..', '.CCCCCCCC.', 'KCCCCCCCCK', '.CCCCCCCC.', 'K.CCCCCC.K'],
  palette: {},
}

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const LAYER_RGB = LAYERS.map((l) => hexToRgb(l.color))
const DESKTOP_TOP = hexToRgb('#6f8fcf')
const DESKTOP_BOTTOM = hexToRgb('#4d6eb0')

function colorAt(worldY: number): string {
  if (worldY < 0) {
    const f = Math.min(1, Math.max(0, (worldY + 600) / 600))
    const c = DESKTOP_TOP.map((v, i) => Math.round(v + (DESKTOP_BOTTOM[i] - v) * f))
    return `rgb(${c[0]},${c[1]},${c[2]})`
  }
  const pts = worldY / PX_PER_POINT
  let i = 0
  while (i < LAYERS.length - 1 && pts >= LAYERS[i + 1].from) i++
  const from = LAYERS[i].from
  const to = i < LAYERS.length - 1 ? LAYERS[i + 1].from : MAX_SCORE + 40
  const f = Math.min(1, Math.max(0, (pts - from) / (to - from)))
  const a = LAYER_RGB[i]
  const b = LAYER_RGB[Math.min(i + 1, LAYERS.length - 1)]
  // Vrstva drží svou barvu a k další přechází až na posledních 35 %.
  const k = Math.max(0, (f - 0.65) / 0.35)
  const c = a.map((v, j) => Math.round(v + (b[j] - v) * k))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

function buildWorld() {
  const rand = rng(42)
  const decos: Deco[] = []
  LAYERS.forEach((l, i) => {
    const y0 = l.from * PX_PER_POINT
    const y1 = (i < LAYERS.length - 1 ? LAYERS[i + 1].from : MAX_SCORE + 30) * PX_PER_POINT
    const count = Math.round((y1 - y0) / 55)
    for (let k = 0; k < count; k++) {
      decos.push({
        x: rand(),
        y: y0 + rand() * (y1 - y0),
        text: l.words[Math.floor(rand() * l.words.length)],
        size: 11 + Math.floor(rand() * 3) * 3,
        alpha: 0.18 + rand() * 0.3,
        drift: (rand() - 0.5) * 6,
        ink: l.ink,
      })
    }
  })
  const bugs: Bug[] = []
  for (let k = 0; k < 34; k++) {
    const y = 60 + rand() * (WORLD_BOTTOM - 500)
    const layer = LAYERS.reduce((acc, l) => (y / PX_PER_POINT >= l.from ? l : acc), LAYERS[0])
    bugs.push({ y, x: rand(), speed: 0.01 + rand() * 0.03, dir: rand() > 0.5 ? 1 : -1, scale: 2 + Math.floor(rand() * 2), ink: layer.ink })
  }
  // Plošné spoje pro hardware a křemík.
  const traces: { pts: [number, number][]; ink: string }[] = []
  for (let k = 0; k < 40; k++) {
    const startPts = 570 + rand() * 140
    let x = rand()
    let y = startPts * PX_PER_POINT
    const pts: [number, number][] = [[x, y]]
    for (let s = 0; s < 4; s++) {
      if (s % 2 === 0) x = Math.min(1, Math.max(0, x + (rand() - 0.5) * 0.3))
      else y += 30 + rand() * 120
      pts.push([x, y])
    }
    traces.push({ pts, ink: startPts >= 650 ? '#1f7a4a' : '#1d5a3f' })
  }
  return { decos, bugs, traces }
}

const WORLD = buildWorld()

export default function Scene({ depth, avatar, anchor = 0.42, probeX = 0.5, reduceMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const target = useRef(depth)
  const anchorRef = useRef(anchor)
  const avatarRef = useRef(avatar)
  const probeXRef = useRef(probeX)
  probeXRef.current = probeX
  target.current = depth
  anchorRef.current = anchor
  avatarRef.current = avatar

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let raf = 0
    let W = 0
    let H = 0
    let cur = target.current * PX_PER_POINT
    let camAnchor = anchorRef.current
    let px0 = probeXRef.current
    let last = performance.now()
    const trail: { x: number; y: number; life: number; ch: string }[] = []

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = Math.floor(W * dpr)
      canvas.height = Math.floor(H * dpr)
      canvas.style.width = W + 'px'
      canvas.style.height = H + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = false
    }
    resize()
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      const goal = target.current * PX_PER_POINT
      const prev = cur
      cur += (goal - cur) * Math.min(1, dt * 1.6)
      if (Math.abs(goal - cur) < 0.5) cur = goal
      camAnchor += (anchorRef.current - camAnchor) * Math.min(1, dt * 2)
      px0 += (probeXRef.current - px0) * Math.min(1, dt * 2)
      const cx = W * px0
      const camY = cur - H * camAnchor
      const moving = Math.abs(cur - prev) > 0.3
      setMusicDepth(Math.min(1, cur / (MAX_SCORE * PX_PER_POINT)))

      // pozadí po pruzích
      const strip = 6
      for (let sy = 0; sy < H; sy += strip) {
        ctx.fillStyle = colorAt(camY + sy)
        ctx.fillRect(0, sy, W, strip)
      }

      // plocha nad „obrazovkou“: hlavní panel a okno
      if (camY < 40) {
        const surf = -camY
        // pixelové mraky jako tapeta
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        for (let k = 0; k < 6; k++) {
          const cx = ((k * 0.19 + t * 0.004 * (reduceMotion ? 0 : 1)) % 1.2) * W - 80
          const cy = surf - 380 + (k % 3) * 90
          ctx.fillRect(cx, cy, 90, 14)
          ctx.fillRect(cx + 16, cy - 12, 56, 12)
        }
        // ikony na ploše
        ctx.font = '600 10px "JetBrains Mono", monospace'
        ;[
          ['Koš', '#c9d6ee'],
          ['Dokumenty', '#ffd23f'],
          ['prod.sql', '#a9c4ff'],
        ].forEach(([label, col], i) => {
          const ix = 28
          const iy = surf - 190 + i * 58
          if (iy < -40) return
          ctx.fillStyle = col
          ctx.fillRect(ix, iy, 28, 22)
          ctx.fillStyle = 'rgba(11,16,32,0.35)'
          ctx.fillRect(ix, iy + 18, 28, 4)
          ctx.fillStyle = '#ffffff'
          ctx.fillText(label, ix - 4, iy + 36)
        })
        // hlavní panel = hladina
        ctx.fillStyle = '#1b2742'
        ctx.fillRect(0, surf - 4, W, 28)
        ctx.fillStyle = '#ffb000'
        ctx.fillRect(10, surf + 2, 46, 16)
        ctx.fillStyle = '#0b1020'
        ctx.font = '700 11px "JetBrains Mono", monospace'
        ctx.fillText('START', 15, surf + 14)
        ctx.fillStyle = '#c9d6ee'
        const clock = new Date()
        ctx.fillText(clock.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }), W - 96, surf + 14)
      }

      // plošné spoje
      ctx.lineWidth = 2
      for (const tr of WORLD.traces) {
        const y0 = tr.pts[0][1] - camY
        if (y0 > H + 200 || tr.pts[tr.pts.length - 1][1] - camY < -200) continue
        ctx.strokeStyle = tr.ink
        ctx.beginPath()
        tr.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y - camY) : ctx.moveTo(x * W, y - camY)))
        ctx.stroke()
        ctx.fillStyle = tr.ink
        for (const [x, y] of tr.pts) ctx.fillRect(x * W - 3, y - camY - 3, 6, 6)
      }

      // dekorace (slova vrstev)
      for (const d of WORLD.decos) {
        const sy = d.y - camY
        if (sy < -30 || sy > H + 30) continue
        const sx = (d.x * W + (reduceMotion ? 0 : Math.sin(t * 0.3 + d.y) * d.drift)) | 0
        ctx.globalAlpha = d.alpha
        ctx.fillStyle = d.ink
        ctx.font = `${d.size}px "Pixelify Sans", monospace`
        ctx.fillText(d.text, sx, sy)
      }
      ctx.globalAlpha = 1

      // hranice vrstev
      ctx.font = '600 11px "JetBrains Mono", monospace'
      for (const l of LAYERS) {
        if (l.from === 0) continue
        const sy = l.from * PX_PER_POINT - camY
        if (sy < -20 || sy > H + 20) continue
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'
        ctx.setLineDash([6, 6])
        ctx.beginPath()
        ctx.moveTo(0, sy)
        ctx.lineTo(W, sy)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = 'rgba(255,255,255,0.45)'
        ctx.fillText(`── ${l.name.toUpperCase()} ──`, 16, sy - 6)
      }

      // zajímavosti
      ctx.font = '11px "JetBrains Mono", monospace'
      FACTS.forEach((f, i) => {
        const sy = f.at * PX_PER_POINT - camY
        if (sy < -20 || sy > H + 20) return
        ctx.fillStyle = 'rgba(220,230,255,0.38)'
        const txt = i % 2 ? `${f.text} ──` : `── ${f.text}`
        const w = ctx.measureText(txt).width
        const x = i % 2 ? W - w - 64 : 64
        ctx.fillText(txt, Math.max(8, x), sy)
      })

      // bugy
      for (const b of WORLD.bugs) {
        if (!reduceMotion) b.x += b.speed * b.dir * dt
        if (b.x > 1.1) b.x = -0.1
        if (b.x < -0.1) b.x = 1.1
        const sy = b.y - camY
        if (sy < -20 || sy > H + 20) continue
        ctx.globalAlpha = 0.55
        drawSprite(ctx, BUG_SPRITE, b.x * W, sy, b.scale, b.ink)
        ctx.globalAlpha = 1
      }

      // pravítko
      const rx = W - 22
      ctx.fillStyle = 'rgba(255,255,255,0.25)'
      ctx.fillRect(rx, 0, 1, H)
      ctx.font = '10px "JetBrains Mono", monospace'
      for (let p = 0; p <= MAX_SCORE; p += 25) {
        const sy = p * PX_PER_POINT - camY
        if (sy < -10 || sy > H + 10) continue
        const major = p % 100 === 0
        ctx.fillRect(rx - (major ? 10 : 5), sy, major ? 10 : 5, 1)
        if (major) ctx.fillText(String(p), rx - 36, sy + 4)
      }

      // sonda hráče
      const av = AVATARS.find((a) => a.id === avatarRef.current) ?? AVATARS[0]
      const { w, h } = spriteSize(av.sprite)
      const scale = 4
      const px = cx - (w * scale) / 2
      const bob = reduceMotion ? 0 : Math.sin(t * 2.2) * 4
      // Na povrchu sonda stojí na hlavním panelu, pod ním je vystředěná na hloubku.
      const lift = Math.max(0.5, 1.15 - cur / 40)
      const py = cur - camY - h * scale * lift + (cur < 20 ? 0 : bob)
      if (moving && !reduceMotion && Math.random() < 0.6) {
        trail.push({ x: cx + (Math.random() - 0.5) * 30, y: py, life: 1, ch: Math.random() > 0.5 ? '1' : '0' })
      }
      ctx.font = '12px "Pixelify Sans", monospace'
      for (let k = trail.length - 1; k >= 0; k--) {
        const p = trail[k]
        p.life -= dt * 1.2
        p.y -= dt * 30
        if (p.life <= 0) {
          trail.splice(k, 1)
          continue
        }
        ctx.globalAlpha = p.life * 0.7
        ctx.fillStyle = '#39ff88'
        ctx.fillText(p.ch, p.x, p.y)
      }
      ctx.globalAlpha = 1
      // záře kolem sondy v hloubce
      const glow = Math.min(1, cur / (400 * PX_PER_POINT))
      if (glow > 0.05) {
        const g = ctx.createRadialGradient(cx, py + (h * scale) / 2, 4, cx, py + (h * scale) / 2, 90)
        g.addColorStop(0, `rgba(255,176,0,${0.22 * glow})`)
        g.addColorStop(1, 'rgba(255,176,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - 90, py - 90 + (h * scale) / 2, 180, 180)
      }
      drawSprite(ctx, av.sprite, px, py, scale)

      // značka na pravítku
      ctx.fillStyle = '#ffb000'
      ctx.font = '700 10px "JetBrains Mono", monospace'
      const my = cur - camY
      ctx.fillRect(rx - 4, my - 1, 8, 3)
      ctx.fillText('TY', rx - 30, my + 4)

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reduceMotion])

  return <canvas ref={canvasRef} className="scene" aria-hidden="true" />
}
