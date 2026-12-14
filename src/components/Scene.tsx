import { useEffect, useRef } from 'react'
import { AVATARS, CREATURES } from '../data/collect'
import { FACTS, LAYERS, MAX_SCORE, PX_PER_POINT } from '../data/world'
import { rng } from '../game/daily'
import { setMusicDepth } from '../game/sound'
import { drawSprite, spriteSize } from './sprite'
import { buildProps, drawLandmarks, drawProp, shade, wallWidth, AMBER, RED } from './props'

interface Props {
  /** Cílová hloubka v bodech. */
  depth: number
  avatar: string
  /** Kde na obrazovce (0–1) má být sonda. */
  anchor?: number
  /** Vodorovná pozice sondy (0–1). */
  probeX?: number
  reduceMotion?: boolean
  /** Scéna se posouvá spolu se stránkou (úvod: hlavní panel drží pozici vůči nadpisu). */
  scroll?: boolean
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
    const count = Math.round((y1 - y0) / 85)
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
  return { decos, bugs, traces, ...buildProps(rng(7)) }
}

const WORLD = buildWorld()

/** Jak dlouho trvá sestup o daný počet bodů (ms). Sdílí to scéna i hra. */
export function descentMs(points: number) {
  return Math.round(1000 * Math.min(2, Math.max(1, 0.85 + Math.abs(points) * 0.0075)))
}
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

// Tvorové ze sbírky žijí ve svých vrstvách.
const HOMES: Record<string, number> = {
  kachna: 18, nullpointer: 70, 'race-condition': 135, 'memory-leak': 200, spaghetti: 225, cron: 290,
  heisenbug: 350, 'fork-bomba': 380, zombie: 395, segfault: 450, 'zero-day': 530,
}
const CRITTERS = CREATURES.filter((c) => HOMES[c.id] !== undefined).map((c, i) => ({
  id: c.id,
  sprite: c.sprite,
  y: HOMES[c.id] * PX_PER_POINT,
  seed: i * 1.37,
  speed: 0.05 + (i % 4) * 0.02,
}))

export default function Scene({ depth, avatar, anchor = 0.42, probeX = 0.5, reduceMotion, scroll = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const target = useRef(depth)
  const anchorRef = useRef(anchor)
  const avatarRef = useRef(avatar)
  const probeXRef = useRef(probeX)
  probeXRef.current = probeX
  const scrollRef = useRef(scroll)
  scrollRef.current = scroll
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
    // Sestup jako tween s pevnou délkou (ne exponenciální doplazení).
    let goalPx = cur
    let fromPx = cur
    let tStart = 0
    let tDur = 1
    let goalAnchor = camAnchor
    let fromAnchor = camAnchor
    let aStart = 0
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
      if (goal !== goalPx) {
        fromPx = cur
        goalPx = goal
        tStart = now
        tDur = descentMs((goal - cur) / PX_PER_POINT)
      }
      const k = Math.min(1, (now - tStart) / tDur)
      cur = fromPx + (goalPx - fromPx) * easeInOut(k)
      if (anchorRef.current !== goalAnchor) {
        fromAnchor = camAnchor
        goalAnchor = anchorRef.current
        aStart = now
      }
      camAnchor = fromAnchor + (goalAnchor - fromAnchor) * easeInOut(Math.min(1, (now - aStart) / 900))
      px0 += (probeXRef.current - px0) * Math.min(1, dt * 2)
      const cx = W * px0
      const camY = cur - H * camAnchor + (scrollRef.current ? window.scrollY : 0)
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
        // otevřené aplikace na panelu
        ctx.font = '600 10px "JetBrains Mono", monospace'
        ;['terminal', 'kirk.exe'].forEach((label, i) => {
          const bx = 66 + i * 92
          ctx.fillStyle = i ? '#2c3d63' : '#233254'
          ctx.fillRect(bx, surf + 1, 84, 18)
          ctx.fillStyle = i ? AMBER : '#39ff88'
          ctx.fillRect(bx + 6, surf + 6, 8, 8)
          ctx.fillStyle = '#c9d6ee'
          ctx.fillText(label, bx + 20, surf + 14)
        })
        // ikony vpravo
        ;[
          ['TODO.txt', '#e8eefc'],
          ['hra.exe', '#39ff88'],
        ].forEach(([label, col], i) => {
          const ix = W - 96
          const iy = surf - 160 + i * 58
          if (iy < -40) return
          ctx.fillStyle = col
          ctx.fillRect(ix, iy, 24, 26)
          ctx.fillStyle = 'rgba(11,16,32,0.35)'
          ctx.fillRect(ix + 4, iy + 6, 16, 2)
          ctx.fillRect(ix + 4, iy + 12, 12, 2)
          ctx.fillStyle = '#ffffff'
          ctx.fillText(label, ix - 8, iy + 40)
        })
      }

      // vzdálené siluety (paralaxa)
      for (const tw of WORLD.towers) {
        const sy = tw.y - camY * 0.5
        if (sy > H || sy + tw.h < 0) continue
        if (camY + sy < 40) continue
        const x = tw.x * W
        ctx.fillStyle = shade(colorAt(camY + sy + tw.h / 2), 0.82)
        ctx.fillRect(x, sy, tw.w, tw.h)
        ctx.fillStyle = shade(colorAt(camY + sy + tw.h / 2), 1.18)
        for (let wy = 10; wy < tw.h - 8; wy += 14) {
          for (let wx = 8; wx < tw.w - 8; wx += 12) {
            const on = Math.sin(tw.seed + wx * 3.1 + wy * 7.7 + Math.floor(t * 0.2 + wx)) > 0.35
            if (on) ctx.fillRect(x + wx, sy + wy, 4, 3)
          }
        }
      }

      // stoupající bity
      ctx.font = '12px "Pixelify Sans", monospace'
      const span = H + 40
      for (const b of WORLD.bits) {
        const raw = b.y * span - camY * 0.6 * b.z - (reduceMotion ? 0 : t * 14 * b.z)
        const sy = (((raw % span) + span) % span) - 20
        if (camY + sy < 40) continue
        ctx.globalAlpha = 0.1 + b.z * 0.22
        ctx.fillStyle = camY + sy > 570 * PX_PER_POINT ? '#2fae6a' : '#bcd0ff'
        ctx.fillText(b.ch, b.x * W, sy)
      }
      ctx.globalAlpha = 1

      drawLandmarks(ctx, camY, W, H, reduceMotion ? 0 : t)

      // stěny šachty
      for (let sy = 0; sy < H; sy += 8) {
        const wy = camY + sy
        if (wy < 24) continue
        const base = colorAt(wy)
        const body = shade(base, 0.55)
        const edge = shade(base, 1.35)
        const deep = shade(base, 0.4)
        for (const side of [-1, 1]) {
          const w = wallWidth(Math.floor(wy / 8) * 8, side, W)
          const x0 = side < 0 ? 0 : W - w
          ctx.fillStyle = body
          ctx.fillRect(x0, sy, w, 8)
          ctx.fillStyle = edge
          ctx.fillRect(side < 0 ? w - 3 : x0, sy, 3, 8)
          const row = Math.floor(wy / 8)
          const hh = Math.sin(row * 91.7 + side * 13.3) * 43758.5453
          const r = hh - Math.floor(hh)
          if (r > 0.72 && w > 24) {
            ctx.fillStyle = deep
            ctx.fillRect(x0 + (side < 0 ? 6 + r * (w - 30) : 10 + (1 - r) * (w - 30)), sy + 2, 12, 4)
          }
        }
      }

      // rekvizity vrstev
      const ps = W < 700 ? 2 : 3
      ctx.globalAlpha = W < 700 ? 0.55 : 0.9
      for (const p of WORLD.props) {
        const sy = p.y - camY
        if (sy < -120 || sy > H + 40) continue
        const wall = wallWidth(Math.floor(p.y / 8) * 8, p.side, W)
        let sx = p.x * W
        sx = p.side < 0 ? Math.max(sx, wall + 16) : Math.min(sx, W - wall - 16 - 44 * ps)
        drawProp(ctx, p, sx, sy, ps, reduceMotion ? 0 : t, W)
      }
      ctx.globalAlpha = 1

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
        const wall = wallWidth(Math.floor((f.at * PX_PER_POINT) / 8) * 8, i % 2 ? 1 : -1, W)
        const x = i % 2 ? W - w - wall - 40 : wall + 20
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

      // tvorové
      const probeScreenY = cur - camY
      for (const c of CRITTERS) {
        const tt = reduceMotion ? 0 : t
        const fx = 0.5 + 0.38 * Math.sin(tt * c.speed + c.seed * 4)
        const dir = Math.cos(tt * c.speed + c.seed * 4) >= 0 ? 1 : -1
        let x = fx * W
        const sy = c.y - camY + Math.sin(tt * 1.3 + c.seed) * 10
        if (sy < -60 || sy > H + 60) continue
        const { w: cw } = spriteSize(c.sprite)
        let alpha = 0.85
        if (c.id === 'heisenbug') {
          // jakmile se na něj podíváš, zmizí
          const d = Math.hypot(x - cx, sy - probeScreenY)
          alpha = Math.max(0, Math.min(0.85, (d - 160) / 200))
        }
        if (c.id === 'segfault' && Math.sin(tt * 7 + c.seed) > 0.85) {
          x += (Math.random() - 0.5) * 24
          ctx.globalAlpha = 0.5
          drawSprite(ctx, c.sprite, x + 4, sy, 3, RED)
        }
        ctx.globalAlpha = alpha
        const copies = c.id === 'fork-bomba' ? 1 + (Math.floor(tt * 0.8) % 4) : 1
        for (let k = 0; k < copies; k++) {
          const ox = -dir * k * (cw * 3 + 6)
          ctx.save()
          if (dir < 0) {
            ctx.translate(x + ox + cw * 3, 0)
            ctx.scale(-1, 1)
            drawSprite(ctx, c.sprite, 0, sy + k * 4, 3)
          } else drawSprite(ctx, c.sprite, x + ox, sy + k * 4, 3)
          ctx.restore()
        }
        ctx.globalAlpha = 1
      }

      // tma v hloubce a světlo sondy
      const dark = Math.max(0, Math.min(0.62, (camY / PX_PER_POINT - 300) / 500))
      if (dark > 0.01) {
        const ly = probeScreenY
        const g = ctx.createRadialGradient(cx, ly + 60, 40, cx, ly + 60, Math.max(W, H) * 0.6)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(0.35, `rgba(0,0,0,${dark * 0.45})`)
        g.addColorStop(1, `rgba(0,0,0,${dark})`)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        // kužel světla pod sondou
        const cone = ctx.createLinearGradient(0, ly, 0, ly + 320)
        cone.addColorStop(0, `rgba(255,200,90,${0.16 * (dark / 0.62)})`)
        cone.addColorStop(1, 'rgba(255,200,90,0)')
        ctx.fillStyle = cone
        ctx.beginPath()
        ctx.moveTo(cx - 14, ly + 20)
        ctx.lineTo(cx + 14, ly + 20)
        ctx.lineTo(cx + 150, ly + 320)
        ctx.lineTo(cx - 150, ly + 320)
        ctx.closePath()
        ctx.fill()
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
