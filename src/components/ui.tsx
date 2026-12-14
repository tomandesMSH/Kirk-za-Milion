import { useEffect, useRef, useState } from 'react'
import type { Sprite } from '../data/collect'
import { TIERS, type Tier } from '../data/world'
import { drawSprite, spriteSize } from './sprite'

export function SpriteView({ sprite, scale = 4, tint, className }: { sprite: Sprite; scale?: number; tint?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { w, h } = spriteSize(sprite)
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, c.width, c.height)
    drawSprite(ctx, sprite, 0, 0, scale, tint)
  }, [sprite, scale, tint])
  return <canvas ref={ref} width={w * scale} height={h * scale} className={'sprite ' + (className ?? '')} aria-hidden="true" />
}

export function TierTag({ tier }: { tier: Tier }) {
  const t = TIERS[tier]
  return (
    <span className="tier-tag" style={{ color: t.color, borderColor: t.color }}>
      {t.name}
    </span>
  )
}

export function Logo({ small }: { small?: boolean }) {
  return (
    <div className={'logo' + (small ? ' logo-small' : '')} aria-label="Kirk za Milion">
      <span className="logo-a">KIRK</span>
      <span className="logo-b">za</span>
      <span className="logo-a">MILION</span>
    </div>
  )
}

export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(t)
  }, [intervalMs])
  return now
}

/** Tlačítko, které potřebuje dvě ťuknutí (pro nevratné akce). */
export function ConfirmButton({ label, confirm, onConfirm, className }: { label: string; confirm: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? confirm : label}
    </button>
  )
}

export const TIER_GLYPH: Record<number, string> = { 0: '⬛', 10: '⬜', 15: '🟫', 30: '🟦', 60: '🟩', 85: '🟪', 100: '🟨' }
