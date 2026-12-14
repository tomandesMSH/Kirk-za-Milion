// Pixelové rekvizity, stěny šachty a paralaxa – aby každá vrstva stacku měla svůj svět.
import { LAYERS, MAX_SCORE, PX_PER_POINT } from '../data/world'

export const AMBER = '#ffb000'
export const GREEN = '#39ff88'
export const RED = '#ff5f56'
export const CYAN = '#7fd8ff'
export const PINK = '#ff8fd0'

type Kind =
  | 'button' | 'checkbox' | 'slider' | 'toggle' | 'dialog'
  | 'code' | 'domtree' | 'tab'
  | 'envelope' | 'pipe' | 'json'
  | 'rack' | 'gear' | 'queue'
  | 'cylinder' | 'table'
  | 'terminal' | 'folder' | 'proc'
  | 'memgrid' | 'hex' | 'irq'
  | 'chip' | 'bios' | 'flash'
  | 'ram' | 'cap' | 'fan'
  | 'crystal' | 'transistor' | 'wafer'

const KINDS: Record<string, Kind[]> = {
  ui: ['button', 'checkbox', 'slider', 'toggle', 'dialog'],
  frontend: ['code', 'domtree', 'tab', 'code'],
  api: ['envelope', 'pipe', 'json', 'envelope'],
  backend: ['rack', 'gear', 'queue', 'rack'],
  db: ['cylinder', 'table', 'cylinder'],
  os: ['terminal', 'folder', 'proc'],
  kernel: ['memgrid', 'hex', 'irq'],
  firmware: ['chip', 'bios', 'flash', 'chip'],
  hardware: ['ram', 'cap', 'fan', 'chip'],
  silicon: ['crystal', 'transistor', 'wafer', 'crystal'],
}

export interface Prop {
  kind: Kind
  x: number // 0–1
  y: number // svět v px
  seed: number
  ink: string
  side: -1 | 1
  speed: number
}

export interface Tower {
  x: number
  y: number // v souřadnicích paralaxy
  w: number
  h: number
  seed: number
}

export const WORLD_H = MAX_SCORE * PX_PER_POINT + 400

export function buildProps(rand: () => number) {
  const props: Prop[] = []
  LAYERS.forEach((l, i) => {
    const y0 = l.from * PX_PER_POINT
    const y1 = (i < LAYERS.length - 1 ? LAYERS[i + 1].from : MAX_SCORE + 30) * PX_PER_POINT
    const kinds = KINDS[l.id] ?? ['button']
    const step = 150
    let k = 0
    for (let y = y0 + 70; y < y1 - 60; y += step * (0.7 + rand() * 0.6)) {
      const side: -1 | 1 = k % 2 ? 1 : -1
      const x = side < 0 ? 0.05 + rand() * 0.2 : 0.72 + rand() * 0.18
      props.push({ kind: kinds[k % kinds.length], x, y, seed: rand() * 1000, ink: l.ink, side, speed: 0.04 + rand() * 0.06 })
      k++
    }
  })
  const towers: Tower[] = []
  for (let k = 0; k < 70; k++) {
    towers.push({ x: rand(), y: 200 + rand() * WORLD_H * 0.55, w: 40 + Math.floor(rand() * 5) * 16, h: 120 + rand() * 340, seed: rand() * 1000 })
  }
  const bits = Array.from({ length: 70 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand() * 0.7, ch: rand() > 0.5 ? '1' : '0' }))
  return { props, towers, bits }
}

/** Hrubý šum po schodech – tvar stěn šachty. */
export function wallWidth(wy: number, side: number, W: number) {
  const k = W < 700 ? 0.45 : 1
  const v =
    40 +
    26 * Math.sin(wy * 0.0037 + side * 1.7) +
    16 * Math.sin(wy * 0.011 + side * 4.1) +
    10 * Math.sin(wy * 0.029 + side * 2.3)
  return Math.max(8, Math.round((v * k) / 8) * 8)
}

export function shade(rgb: string, f: number) {
  const m = rgb.match(/\d+/g)!
  return `rgb(${m.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(+v * f)))).join(',')})`
}

function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

/** Vykreslí jednu rekvizitu. (x, y) = levý horní roh, s = velikost pixelu. */
export function drawProp(ctx: CanvasRenderingContext2D, p: Prop, x: number, y: number, s: number, t: number, W: number) {
  const R = (px: number, py: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x + px * s), Math.round(y + py * s), Math.ceil(w * s), Math.ceil(h * s))
  }
  const ink = p.ink
  const dark = 'rgba(5,9,20,0.55)'
  const blink = (k: number, rate = 1.3) => Math.sin(t * rate + p.seed + k * 2.1) > 0
  switch (p.kind) {
    case 'button': {
      R(0, 1, 20, 7, dark)
      R(1, 0, 18, 1, ink); R(1, 8, 18, 1, ink); R(0, 1, 1, 7, ink); R(19, 1, 1, 7, ink)
      R(1, 1, 18, 6, 'rgba(255,176,0,0.85)')
      R(1, 7, 18, 1, 'rgba(120,70,0,0.9)')
      R(5, 3, 10, 2, '#2a1a00')
      break
    }
    case 'checkbox': {
      for (let r = 0; r < 3; r++) {
        R(0, r * 7, 5, 5, ink); R(1, r * 7 + 1, 3, 3, dark)
        if ((r + Math.floor(p.seed)) % 3 !== 1) { R(1, r * 7 + 2, 1, 1, GREEN); R(2, r * 7 + 3, 1, 1, GREEN); R(3, r * 7 + 1, 1, 2, GREEN) }
        R(7, r * 7 + 2, 8 + ((r * 5 + p.seed) % 7), 1, ink)
      }
      break
    }
    case 'slider': {
      const v = (Math.sin(t * 0.4 + p.seed) + 1) / 2
      for (let r = 0; r < 2; r++) {
        R(0, r * 8 + 2, 24, 1, ink)
        R(0, r * 8 + 2, Math.round(24 * (r ? 1 - v : v)), 1, AMBER)
        R(Math.round(22 * (r ? 1 - v : v)), r * 8, 3, 5, '#e8eefc')
      }
      break
    }
    case 'toggle': {
      for (let r = 0; r < 3; r++) {
        const on = (r + Math.floor(t * 0.3 + p.seed)) % 3 !== 0
        R(0, r * 7, 10, 5, on ? GREEN : ink)
        R(on ? 6 : 1, r * 7 + 1, 3, 3, '#0b1020')
        R(13, r * 7 + 2, 9, 1, ink)
      }
      break
    }
    case 'dialog': {
      R(1, 1, 30, 20, 'rgba(0,0,0,0.25)')
      R(0, 0, 30, 20, '#d7def0')
      R(0, 0, 30, 3, '#3a5cae')
      R(26, 1, 2, 1, RED)
      R(2, 5, 3, 3, AMBER); R(3, 6, 1, 1, '#0b1020')
      R(7, 5, 18, 1, '#55627e'); R(7, 7, 13, 1, '#55627e'); R(7, 9, 16, 1, '#55627e')
      R(6, 14, 9, 4, '#a9b4cc'); R(17, 14, 9, 4, '#a9b4cc'); R(8, 15, 5, 1, '#33405c'); R(19, 15, 5, 1, '#33405c')
      break
    }
    case 'code': {
      R(0, 0, 32, 22, dark)
      R(0, 0, 32, 2, 'rgba(255,255,255,0.08)')
      R(1, 0.5, 1, 1, RED); R(3, 0.5, 1, 1, AMBER); R(5, 0.5, 1, 1, GREEN)
      const cols = [PINK, CYAN, AMBER, GREEN, ink]
      for (let r = 0; r < 7; r++) {
        const h = hash(p.seed + r)
        const ind = Math.floor(hash(p.seed + r * 3) * 3) * 2
        R(1, 4 + r * 2.5, 1.5, 1, 'rgba(255,255,255,0.18)')
        R(4 + ind, 4 + r * 2.5, 4 + h * 8, 1, cols[r % cols.length])
        R(9 + ind + h * 8, 4 + r * 2.5, 3 + hash(h) * 9, 1, cols[(r + 2) % cols.length])
      }
      if (blink(0, 3)) R(4, 4 + 7 * 2.5, 1, 1.5, '#e8eefc')
      break
    }
    case 'domtree': {
      const node = (nx: number, ny: number, c: string) => { R(nx, ny, 6, 4, c); R(nx + 1, ny + 1, 4, 2, dark) }
      node(10, 0, AMBER)
      R(13, 4, 1, 3, ink); R(3, 7, 21, 1, ink)
      R(3, 7, 1, 3, ink); R(13, 7, 1, 3, ink); R(23, 7, 1, 3, ink)
      node(0, 10, ink); node(10, 10, CYAN); node(20, 10, ink)
      R(13, 14, 1, 3, ink); R(9, 17, 9, 1, ink); R(9, 17, 1, 3, ink); R(17, 17, 1, 3, ink)
      node(6, 20, GREEN); node(14, 20, PINK)
      break
    }
    case 'tab': {
      R(0, 3, 34, 16, dark)
      for (let k = 0; k < 3; k++) {
        R(k * 11, 0, 10, 4, k === 1 ? '#d7def0' : ink)
        R(k * 11 + 2, 1.5, 5, 1, k === 1 ? '#33405c' : dark)
      }
      R(2, 6, 30, 2, 'rgba(255,255,255,0.12)')
      R(3, 6.5, 12, 1, CYAN)
      R(2, 10, 14, 7, 'rgba(255,176,0,0.5)'); R(18, 10, 14, 1, ink); R(18, 12, 10, 1, ink); R(18, 14, 12, 1, ink)
      break
    }
    case 'envelope': {
      // letí přes celou šířku
      const span = W / s + 40
      const off = ((t * p.speed * 300 + p.seed * 7) % span) - 20
      const ex = p.side > 0 ? off : span - off - 40
      const X = (px: number, py: number, w: number, h: number, c: string) => R(ex - x / s + px, py, w, h, c)
      for (let k = 1; k < 5; k++) X(p.side > 0 ? -k * 3 : 12 + k * 3, 4, 1, 1, `rgba(255,255,255,${0.3 - k * 0.06})`)
      X(0, 0, 12, 8, '#e8eefc'); X(0, 0, 12, 1, ink); X(1, 1, 2, 1, ink); X(3, 2, 2, 1, ink); X(5, 3, 2, 1, ink); X(7, 2, 2, 1, ink); X(9, 1, 2, 1, ink)
      X(9, 5, 2, 2, AMBER)
      break
    }
    case 'pipe': {
      const len = 40
      const bx = p.side < 0 ? -x / s : 0
      R(bx, 2, len, 6, '#4a5a78'); R(bx, 2, len, 1, '#7d8db0'); R(bx, 7, len, 1, '#2b3448')
      R(bx + len - 2, 0, 3, 10, '#7d8db0')
      for (let k = 0; k < 3; k++) {
        const ox = ((t * 18 + k * 13 + p.seed) % (len - 4))
        R(bx + (p.side < 0 ? ox : len - 4 - ox), 4, 2, 2, [AMBER, GREEN, CYAN][k])
      }
      break
    }
    case 'json': {
      ctx.font = `${Math.round(s * 4)}px "JetBrains Mono", monospace`
      const lines = ['{', '  "id": 42,', '  "ok": true,', '  "tags": []', '}']
      const cols = [ink, CYAN, GREEN, AMBER, ink]
      lines.forEach((ln, i) => { ctx.fillStyle = cols[i]; ctx.fillText(ln, x, y + (i + 1) * s * 5) })
      break
    }
    case 'rack': {
      R(0, 0, 18, 34, '#0d1322'); R(0, 0, 18, 1, '#3a4a6c'); R(0, 0, 1, 34, '#3a4a6c'); R(17, 0, 1, 34, '#232c42')
      for (let u = 0; u < 6; u++) {
        const uy = 2 + u * 5.2
        R(2, uy, 14, 4, '#1d2840'); R(2, uy, 14, 0.6, '#33456c')
        for (let l = 0; l < 3; l++) R(3 + l * 2, uy + 1.5, 1, 1, blink(u * 3 + l, 2 + l) ? (l === 2 ? AMBER : GREEN) : '#173024')
        R(10, uy + 1.5, 5, 1, '#0a0f1a')
      }
      break
    }
    case 'gear': {
      const cx = 10, cy = 10
      const a0 = t * 0.6 * p.side
      for (let k = 0; k < 8; k++) {
        const a = a0 + (k * Math.PI) / 4
        R(cx + Math.cos(a) * 8 - 1.5, cy + Math.sin(a) * 8 - 1.5, 3, 3, ink)
      }
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8
        R(cx + Math.cos(a) * 6 - 1, cy + Math.sin(a) * 6 - 1, 2, 2, ink)
      }
      R(cx - 2, cy - 2, 4, 4, AMBER)
      break
    }
    case 'queue': {
      const n = 6
      R(0, 0, n * 5 + 2, 8, dark); R(0, 0, n * 5 + 2, 1, ink); R(0, 7, n * 5 + 2, 1, ink)
      const fill = 1 + Math.floor(((Math.sin(t * 0.7 + p.seed) + 1) / 2) * (n - 1))
      for (let k = 0; k < fill; k++) R(1 + k * 5, 2, 4, 4, [AMBER, CYAN, GREEN, PINK][k % 4])
      break
    }
    case 'cylinder': {
      for (let d = 0; d < 3; d++) {
        const dy = d * 7
        R(1, dy + 2, 18, 6, '#3b5a99'); R(0, dy + 3, 20, 4, '#3b5a99')
        R(1, dy + 7, 18, 1, '#1f3260')
        R(15, dy + 4, 2, 1, blink(d, 2.5) ? GREEN : '#1a3a2a')
      }
      R(1, 0, 18, 4, '#6f8fd0'); R(0, 1, 20, 2, '#6f8fd0'); R(3, 1, 14, 2, '#8fb0ee')
      break
    }
    case 'table': {
      const cols = 4, rows = 5
      R(0, 0, cols * 8, 4, AMBER)
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        R(c * 8, 4 + r * 4, 8, 4, r % 2 ? 'rgba(255,255,255,0.06)' : dark)
        R(c * 8 + 1, 5.5 + r * 4, 2 + hash(p.seed + r * 7 + c) * 5, 1, c === 0 ? CYAN : ink)
      }
      R(0, 0, 0.5, 24, ink); R(cols * 8, 0, 0.5, 24, ink)
      break
    }
    case 'terminal': {
      R(0, 0, 32, 22, '#05080f'); R(0, 0, 32, 2, '#2b3a58')
      R(1, 0.5, 1, 1, RED); R(3, 0.5, 1, 1, AMBER); R(5, 0.5, 1, 1, GREEN)
      for (let r = 0; r < 5; r++) {
        R(2, 4 + r * 3, 2, 1, GREEN)
        R(5, 4 + r * 3, 5 + hash(p.seed + r) * 18, 1, r % 2 ? '#9fb3d8' : GREEN)
      }
      if (blink(0, 4)) R(2 + 3, 19, 2, 1.5, GREEN)
      break
    }
    case 'folder': {
      for (let k = 0; k < 3; k++) {
        const fx = k * 4, fy = k * 9
        R(fx, fy, 6, 2, '#d99600'); R(fx, fy + 1.5, 14, 7, AMBER); R(fx, fy + 7.5, 14, 1, '#a36f00')
        R(fx + 16, fy + 4, 8 + hash(p.seed + k) * 8, 1, ink)
      }
      break
    }
    case 'proc': {
      ctx.font = `${Math.round(s * 3.4)}px "JetBrains Mono", monospace`
      const procs = ['PID 1 init', 'PID 42 sshd', 'PID 666 cron', 'PID 1337 kirk']
      procs.forEach((ln, i) => {
        const cpu = (Math.sin(t * 0.9 + p.seed + i) + 1) / 2
        ctx.fillStyle = ink
        ctx.fillText(ln, x, y + (i + 1) * s * 6)
        R(30, i * 6 + 2, 12, 2, dark)
        R(30, i * 6 + 2, 12 * cpu, 2, cpu > 0.8 ? RED : GREEN)
      })
      break
    }
    case 'memgrid': {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) {
        const v = hash(p.seed + r * 13 + c + Math.floor(t * 1.5 + r) * 0.37)
        R(c * 3.5, r * 3.5, 3, 3, v > 0.75 ? AMBER : v > 0.45 ? ink : 'rgba(255,255,255,0.07)')
      }
      break
    }
    case 'hex': {
      ctx.font = `${Math.round(s * 3.2)}px "JetBrains Mono", monospace`
      for (let r = 0; r < 5; r++) {
        const addr = (0x7c00 + r * 16 + Math.floor(p.seed)).toString(16).toUpperCase()
        const bytes = Array.from({ length: 4 }, (_, k) => Math.floor(hash(p.seed + r * 5 + k + Math.floor(t * 0.5)) * 256).toString(16).padStart(2, '0').toUpperCase()).join(' ')
        ctx.fillStyle = AMBER
        ctx.fillText(addr, x, y + (r + 1) * s * 5)
        ctx.fillStyle = ink
        ctx.fillText(bytes, x + s * 13, y + (r + 1) * s * 5)
      }
      break
    }
    case 'irq': {
      for (let k = 0; k < 4; k++) {
        const on = blink(k, 3 + k)
        R(0, k * 5, 34, 1, 'rgba(255,255,255,0.1)')
        for (let q = 0; q < 34; q += 2) {
          const hi = Math.sin(q * 0.8 + t * (2 + k) + p.seed) > 0.3
          R(q, k * 5 + (hi ? -1.5 : 0), 2, 1, on ? ink : 'rgba(255,255,255,0.15)')
        }
      }
      break
    }
    case 'chip': {
      R(4, 0, 20, 16, '#151a22'); R(4, 0, 20, 1, '#3a4250'); R(5, 1, 2, 2, '#3a4250')
      for (let k = 0; k < 7; k++) { R(1, 1 + k * 2.2, 3, 1, '#b8c0cc'); R(24, 1 + k * 2.2, 3, 1, '#b8c0cc') }
      R(8, 6, 12, 1, '#5d6676'); R(8, 9, 8, 1, '#5d6676')
      if (blink(0, 1.6)) R(20, 12, 2, 2, GREEN)
      break
    }
    case 'bios': {
      R(0, 0, 36, 20, '#0010a8')
      ctx.font = `${Math.round(s * 3.2)}px "JetBrains Mono", monospace`
      ctx.fillStyle = '#e8eefc'
      ;['POST ... OK', 'RAM 640K OK', blink(0, 2) ? 'Boot: _' : 'Boot:'].forEach((ln, i) => ctx.fillText(ln, x + s * 2, y + s * (5 + i * 5)))
      break
    }
    case 'flash': {
      R(0, 0, 30, 12, '#1d6b3f'); R(0, 0, 30, 1, '#2f9a5c')
      R(3, 3, 10, 7, '#151a22'); R(16, 3, 10, 7, '#151a22')
      for (let k = 0; k < 8; k++) R(1 + k * 3.6, 12, 2, 2, '#d4af37')
      break
    }
    case 'ram': {
      R(0, 0, 40, 12, '#1f7a4a'); R(0, 0, 40, 1, '#3aa86a')
      for (let k = 0; k < 4; k++) R(2 + k * 9.5, 2, 7, 6, '#121820')
      for (let k = 0; k < 19; k++) R(1 + k * 2.1, 10, 1.2, 2, '#d4af37')
      R(19, 10, 2, 2, '#08110e')
      break
    }
    case 'cap': {
      for (let k = 0; k < 3; k++) {
        const cx = k * 9
        R(cx, 2, 7, 12, '#2a3f8a'); R(cx, 2, 7, 2, '#b8c0cc'); R(cx + 5, 4, 1, 9, '#6f86d8')
        R(cx + 2, 14, 1, 3, '#b8c0cc'); R(cx + 4, 14, 1, 3, '#b8c0cc')
      }
      break
    }
    case 'fan': {
      R(0, 0, 22, 22, '#1a2128'); R(1, 1, 20, 20, '#0b0f12')
      const a0 = t * 4 * p.side
      for (let b = 0; b < 4; b++) for (let r = 2; r < 9; r++) {
        const a = a0 + (b * Math.PI) / 2 + r * 0.08
        R(11 + Math.cos(a) * r - 1, 11 + Math.sin(a) * r - 1, 2, 2, ink)
      }
      R(9.5, 9.5, 3, 3, '#3a4250')
      break
    }
    case 'crystal': {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        const cx = c * 6 + (r % 2) * 3, cy = r * 5
        if (c < 4) R(cx + 1.5, cy + 0.5, 4.5, 0.6, 'rgba(47,174,106,0.45)')
        R(cx, cy, 2, 2, hash(p.seed + r * 5 + c) > 0.85 && blink(r + c, 2) ? '#c8ffe0' : ink)
      }
      break
    }
    case 'transistor': {
      R(0, 10, 30, 1, ink)
      R(8, 4, 14, 2, AMBER)
      R(14, 0, 2, 4, AMBER)
      R(6, 6, 2, 5, ink); R(22, 6, 2, 5, ink)
      R(9, 7, 12, 2, blink(0, 2.4) ? GREEN : '#174a2c')
      R(0, 14, 30, 4, 'rgba(47,174,106,0.18)')
      break
    }
    case 'wafer': {
      const r0 = 13
      for (let yy = -r0; yy <= r0; yy += 2) for (let xx = -r0; xx <= r0; xx += 2) {
        if (xx * xx + yy * yy > r0 * r0) continue
        R(r0 + xx, r0 + yy, 1.7, 1.7, hash(p.seed + xx * 31 + yy) > 0.92 ? AMBER : 'rgba(150,180,200,0.55)')
      }
      break
    }
  }
}

/** Velké orientační body na hranicích vrstev (jako vraky v hlubinách). */
export function drawLandmarks(ctx: CanvasRenderingContext2D, camY: number, W: number, H: number, t: number) {
  const P = PX_PER_POINT
  const vis = (y: number, h: number) => y - camY < H + 40 && y + h - camY > -40
  const cx = W / 2

  // FIREWALL – zeď s branou na portu 443
  {
    const y = 100 * P - 150
    if (vis(y - 30, 140)) {
      const sy = y - camY
      const gap = Math.min(180, W * 0.22)
      for (let r = 0; r < 8; r++) {
        for (let bx = -(r % 2) * 18; bx < W; bx += 36) {
          if (bx + 34 > cx - gap / 2 && bx < cx + gap / 2) continue
          ctx.fillStyle = (r * 7 + Math.floor(bx / 36)) % 5 === 0 ? '#8d4636' : '#743528'
          ctx.fillRect(bx, sy + r * 13, 34, 11)
        }
      }
      ctx.fillStyle = '#3d1a14'
      ctx.fillRect(0, sy + 104, W, 4)
      for (let fx = 0; fx < W; fx += 6) {
        if (fx > cx - gap / 2 && fx < cx + gap / 2) continue
        const h = 6 + Math.abs(Math.sin(fx * 0.37 + t * 6) + Math.sin(fx * 0.11 - t * 3.3)) * 9
        ctx.fillStyle = h > 16 ? RED : AMBER
        ctx.fillRect(fx, sy - h, 5, h)
        ctx.fillStyle = '#ffe08a'
        ctx.fillRect(fx + 1, sy - h * 0.4, 3, h * 0.4)
      }
      ctx.fillStyle = '#c9d6ee'
      ctx.fillRect(cx - gap / 2 - 4, sy - 2, 4, 110)
      ctx.fillRect(cx + gap / 2, sy - 2, 4, 110)
      ctx.font = '600 12px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = GREEN
      ctx.fillText(':443 ALLOW', cx, sy + 30)
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillText('FIREWALL', cx, sy + 60)
      ctx.textAlign = 'left'
    }
  }

  // B-strom indexu v databázi
  {
    const y = 250 * P + 140
    if (vis(y, 260)) {
      const sy = y - camY
      const node = (x: number, ny: number, keys: string[], hi = false) => {
        const w = keys.length * 34 + 6
        ctx.fillStyle = 'rgba(8,14,30,0.75)'
        ctx.fillRect(x - w / 2, ny, w, 26)
        ctx.fillStyle = hi ? AMBER : '#5f83c8'
        ctx.fillRect(x - w / 2, ny, w, 2)
        ctx.fillRect(x - w / 2, ny + 24, w, 2)
        ctx.font = '600 11px "JetBrains Mono", monospace'
        keys.forEach((k, i) => {
          ctx.fillStyle = hi ? AMBER : '#a9c4ff'
          ctx.fillText(k, x - w / 2 + 8 + i * 34, ny + 17)
          if (i) { ctx.fillStyle = '#2e4470'; ctx.fillRect(x - w / 2 + 3 + i * 34, ny + 4, 2, 18) }
        })
      }
      const line = (x1: number, y1: number, x2: number, y2: number) => {
        ctx.strokeStyle = '#3b5a99'
        ctx.lineWidth = 2
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
      }
      const xs = [0.2, 0.5, 0.8].map((f) => W * f)
      xs.forEach((x) => line(cx, sy + 26, x, sy + 90))
      const leaves: number[] = []
      xs.forEach((x) => { line(x, sy + 116, x - W * 0.08, sy + 180); line(x, sy + 116, x + W * 0.08, sy + 180); leaves.push(x - W * 0.08, x + W * 0.08) })
      node(cx, sy, ['42', '137'], true)
      node(xs[0], sy + 90, ['7', '23']); node(xs[1], sy + 90, ['64', '99']); node(xs[2], sy + 90, ['256', '404'])
      const hot = Math.floor(t * 1.2) % leaves.length
      leaves.forEach((x, i) => node(x, sy + 180, [String(i * 37 + 3)], i === hot))
      ctx.fillStyle = '#5f83c8'
      for (let i = 0; i < leaves.length - 1; i++) ctx.fillRect(leaves[i] + 24, sy + 192, leaves[i + 1] - leaves[i] - 48, 2)
    }
  }

  // RING 0 – soustředné kruhy ochrany
  {
    const y = 410 * P + 260
    if (vis(y - 230, 460)) {
      const sy = y - camY
      const rings = [
        { r: 220, n: 64, v: 0.05, c: '#2e4166', label: 'ring 3' },
        { r: 160, n: 48, v: -0.09, c: '#3d5584', label: 'ring 2' },
        { r: 104, n: 32, v: 0.14, c: '#4d6a9c', label: 'ring 1' },
        { r: 52, n: 18, v: -0.25, c: AMBER, label: '' },
      ]
      for (const rg of rings) {
        for (let k = 0; k < rg.n; k++) {
          if (k % 4 === 3) continue
          const a = (k / rg.n) * Math.PI * 2 + t * rg.v
          ctx.fillStyle = rg.c
          ctx.fillRect(Math.round(cx + Math.cos(a) * rg.r) - 3, Math.round(sy + Math.sin(a) * rg.r) - 3, 6, 6)
        }
        if (rg.label) {
          ctx.font = '11px "JetBrains Mono", monospace'
          ctx.fillStyle = 'rgba(200,215,245,0.45)'
          ctx.fillText(rg.label, cx + rg.r + 10, sy + 4)
        }
      }
      ctx.font = '700 14px "Pixelify Sans", monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = AMBER
      ctx.fillText('RING 0', cx, sy + 5)
      ctx.textAlign = 'left'
    }
  }

  // Procesor v patici
  {
    const y = 570 * P + 120
    const S = Math.min(220, W * 0.4)
    if (vis(y, S + 20)) {
      const sy = y - camY
      const x0 = cx - S / 2
      ctx.strokeStyle = '#1f7a4a'
      ctx.lineWidth = 2
      for (let k = 0; k < 10; k++) {
        const yy = sy + 16 + k * ((S - 32) / 9)
        ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 - 40 - k * 8, yy); ctx.lineTo(x0 - 40 - k * 8, yy + 40 + k * 4); ctx.lineTo(0, yy + 40 + k * 4); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(x0 + S, yy); ctx.lineTo(x0 + S + 40 + k * 8, yy); ctx.lineTo(x0 + S + 40 + k * 8, yy - 30 - k * 3); ctx.lineTo(W, yy - 30 - k * 3); ctx.stroke()
      }
      const pulse = (t * 0.8) % 1
      ctx.fillStyle = GREEN
      for (let k = 0; k < 10; k += 3) {
        const yy = sy + 16 + k * ((S - 32) / 9)
        ctx.fillRect(x0 - (40 + k * 8) * pulse - 3, yy - 3, 6, 6)
      }
      ctx.fillStyle = '#0c3a24'
      ctx.fillRect(x0 - 8, sy - 8, S + 16, S + 16)
      ctx.fillStyle = '#1f7a4a'
      ctx.fillRect(x0, sy, S, S)
      ctx.fillStyle = '#d4af37'
      for (let k = 0; k < 14; k++) {
        const o = 10 + k * ((S - 24) / 13)
        ctx.fillRect(x0 + o, sy + 3, 4, 4); ctx.fillRect(x0 + o, sy + S - 7, 4, 4)
        ctx.fillRect(x0 + 3, sy + o, 4, 4); ctx.fillRect(x0 + S - 7, sy + o, 4, 4)
      }
      const m = S * 0.16
      ctx.fillStyle = '#7e8894'
      ctx.fillRect(x0 + m, sy + m, S - 2 * m, S - 2 * m)
      ctx.fillStyle = '#aab4c0'
      ctx.fillRect(x0 + m, sy + m, S - 2 * m, 4)
      ctx.fillStyle = '#5a636e'
      ctx.font = `700 ${Math.round(S * 0.09)}px "Pixelify Sans", monospace`
      ctx.textAlign = 'center'
      ctx.fillText('KIRK-86', cx, sy + S / 2)
      ctx.font = `${Math.round(S * 0.055)}px "JetBrains Mono", monospace`
      ctx.fillText('4.77 MHz · 1 000 000 T', cx, sy + S / 2 + S * 0.1)
      ctx.textAlign = 'left'
    }
  }

  // Dno: písek a poklad
  {
    const floor = MAX_SCORE * P + 46
    if (vis(floor - 120, 500)) {
      const sy = floor - camY
      ctx.fillStyle = '#7a6a45'
      for (let x = 0; x < W; x += 8) {
        const h = 10 + Math.round((Math.sin(x * 0.013) * 8 + Math.sin(x * 0.047) * 4) / 4) * 4
        ctx.fillRect(x, sy - h, 8, h + 400)
      }
      ctx.fillStyle = '#a89060'
      for (let x = 0; x < W; x += 8) {
        const h = 10 + Math.round((Math.sin(x * 0.013) * 8 + Math.sin(x * 0.047) * 4) / 4) * 4
        ctx.fillRect(x, sy - h, 8, 4)
        if ((x * 37) % 11 === 0) ctx.fillRect(x + 2, sy - h + 12 + ((x * 13) % 30), 3, 3)
      }
      // truhla
      const bx = cx + Math.min(260, W * 0.22)
      const by = sy - 64
      ctx.fillStyle = '#5a3418'; ctx.fillRect(bx, by + 18, 76, 46)
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(bx, by, 76, 20)
      ctx.fillStyle = '#d4af37'
      ctx.fillRect(bx, by + 16, 76, 4); ctx.fillRect(bx + 8, by, 4, 64); ctx.fillRect(bx + 64, by, 4, 64)
      ctx.fillRect(bx + 33, by + 22, 10, 12)
      ctx.fillStyle = '#3a200c'; ctx.fillRect(bx + 37, by + 26, 2, 5)
      // mince
      const coins: [number, number][] = [[-34, 54], [-22, 58], [-28, 48], [86, 56], [96, 60], [90, 50], [-46, 60], [106, 62]]
      for (const [ox, oy] of coins) {
        ctx.fillStyle = '#d4af37'; ctx.fillRect(bx + ox, by + oy, 10, 6)
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(bx + ox + 2, by + oy, 6, 2)
      }
      for (let k = 0; k < 4; k++) {
        const ph = (t * 0.9 + k * 0.37) % 1
        if (ph > 0.5) continue
        const sx = bx + 10 + ((k * 29) % 66), sy2 = by - 8 - ((k * 17) % 20)
        const a = 1 - ph * 2
        ctx.fillStyle = `rgba(255,240,180,${a})`
        ctx.fillRect(sx - 1, sy2 - 4, 2, 10); ctx.fillRect(sx - 4, sy2 - 1, 10, 2)
      }
      ctx.font = '700 13px "Pixelify Sans", monospace'
      ctx.fillStyle = AMBER
      ctx.textAlign = 'center'
      ctx.fillText('1 000 000', bx + 38, by - 18)
      ctx.textAlign = 'left'
    }
  }
}
