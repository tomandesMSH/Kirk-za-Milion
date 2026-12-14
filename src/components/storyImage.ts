import { TIERS, layerAt, type Tier } from '../data/world'

interface StoryInput {
  title: string
  score: number
  tiers: Tier[]
  percentile: number | null
  streak: number
  lines?: string[]
}

/** Vykreslí obrázek 1080×1920 do stories a vrátí ho jako PNG blob. */
export async function storyImage(inp: StoryInput): Promise<Blob> {
  await document.fonts?.ready
  const W = 1080
  const H = 1920
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  // pozadí: od povrchu ke křemíku
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#34558e')
  g.addColorStop(0.35, '#1c3156')
  g.addColorStop(0.7, '#0f192b')
  g.addColorStop(1, '#040806')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // dekorace
  ctx.globalAlpha = 0.12
  ctx.fillStyle = '#a9c4ff'
  ctx.font = '34px "Pixelify Sans", monospace'
  const words = ['<div>', 'SELECT *', 'syscall', '0xDEADBEEF', 'fork()', '200 OK', 'NAND', '{ }']
  for (let i = 0; i < 26; i++) ctx.fillText(words[i % words.length], (i * 397) % (W - 200), 120 + ((i * 271) % (H - 200)))
  ctx.globalAlpha = 1

  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffb000'
  ctx.font = '700 104px "Pixelify Sans", monospace'
  ctx.fillText('KIRK za MILION', W / 2, 220)
  ctx.fillStyle = '#c9d6ee'
  ctx.font = '600 40px "JetBrains Mono", monospace'
  ctx.fillText(inp.title, W / 2, 300)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 260px "Pixelify Sans", monospace'
  ctx.fillText(String(inp.score), W / 2, 590)
  ctx.font = '600 44px "JetBrains Mono", monospace'
  ctx.fillStyle = '#39ff88'
  ctx.fillText('vrstva: ' + layerAt(inp.score).name, W / 2, 670)

  // sloupce kol
  const colW = 104
  const x0 = W / 2 - (colW * 7) / 2
  const top = 760
  const depth = 560
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x0 - 20, top)
  ctx.lineTo(x0 + colW * 7 + 20, top)
  ctx.stroke()
  inp.tiers.forEach((t, i) => {
    const cx = x0 + i * colW + colW / 2
    if (t > 0) {
      ctx.fillStyle = TIERS[t].color
      ctx.fillRect(cx - 30, top, 60, (t / 100) * depth)
    } else {
      ctx.fillStyle = '#5b6478'
      ctx.font = '700 60px "JetBrains Mono", monospace'
      ctx.fillText('×', cx, top + 70)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.font = '600 32px "JetBrains Mono", monospace'
    ctx.fillText(String(i + 1), cx, top + depth + 60)
  })

  let y = top + depth + 160
  ctx.font = '700 48px "JetBrains Mono", monospace'
  if (inp.percentile !== null) {
    ctx.fillStyle = '#ffffff'
    ctx.fillText(`HLOUBĚJI NEŽ ${inp.percentile} % HRÁČŮ`, W / 2, y)
    y += 80
  }
  if (inp.streak > 1) {
    ctx.fillStyle = '#ffb000'
    ctx.fillText(`SÉRIE ${inp.streak} DNÍ`, W / 2, y)
    y += 80
  }
  ctx.fillStyle = '#c9d6ee'
  ctx.font = '36px "JetBrains Mono", monospace'
  for (const l of inp.lines ?? []) {
    ctx.fillText(l, W / 2, y)
    y += 56
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.font = '32px "JetBrains Mono", monospace'
  ctx.fillText('Dokážeš se dostat hlouběji?', W / 2, H - 90)

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'))
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
