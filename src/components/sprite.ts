import type { Sprite } from '../data/collect'

export function spriteSize(s: Sprite) {
  return { w: Math.max(...s.rows.map((r) => r.length)), h: s.rows.length }
}

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, scale: number, tint?: string) {
  for (let r = 0; r < s.rows.length; r++) {
    const row = s.rows[r]
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]
      if (ch === '.' || ch === ' ') continue
      ctx.fillStyle = tint ?? s.palette[ch] ?? '#ff00ff'
      ctx.fillRect(Math.round(x + c * scale), Math.round(y + r * scale), Math.ceil(scale), Math.ceil(scale))
    }
  }
}
