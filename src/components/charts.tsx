import { TIERS, type Tier } from '../data/world'
import type { Distribution } from '../game/stats'

/** Rozložení skóre hráčů s vyznačeným výsledkem hráče. */
export function BellCurve({ dist, score }: { dist: Distribution; score: number }) {
  const W = 360
  const H = 110
  const pad = 10
  // vyhlazení klouzavým průměrem
  const smooth = dist.histogram.map((_, i, a) => {
    const win = a.slice(Math.max(0, i - 2), i + 3)
    return win.reduce((x, y) => x + y, 0) / win.length
  })
  const sMax = Math.max(1, ...smooth)
  const x = (v: number) => pad + (v / 700) * (W - pad * 2)
  const y = (c: number) => H - 22 - (c / sMax) * (H - 40)
  const pts = smooth.map((c, i) => `${x(i * dist.binSize + dist.binSize / 2).toFixed(1)},${y(c).toFixed(1)}`)
  const area = `M${x(0)},${H - 22} L${pts.join(' L')} L${x(700)},${H - 22} Z`
  const line = `M${pts.join(' L')}`
  const yx = x(Math.min(700, score))
  return (
    <svg className="chart bell" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Rozložení skóre hráčů, tvoje skóre ${score}`}>
      <path d={area} className="bell-area" />
      <path d={line} className="bell-line" />
      <line x1={pad} x2={W - pad} y1={H - 22} y2={H - 22} className="axis" />
      {[0, 100, 200, 300, 400, 500, 600, 700].map((v) => (
        <text key={v} x={x(v)} y={H - 8} className="tick" textAnchor="middle">
          {v}
        </text>
      ))}
      <line x1={yx} x2={yx} y1={8} y2={H - 22} className="you-line" />
      <rect x={yx - 3} y={6} width={6} height={6} className="you-dot" />
      <text x={yx} y={H - 25} className="you-label" textAnchor={score > 600 ? 'end' : 'start'} dx={score > 600 ? -5 : 5}>
        TY
      </text>
    </svg>
  )
}

/** Graf hloubky po kolech: čím delší sloupec dolů, tím vzácnější odpověď. */
export function DiveLog({ tiers }: { tiers: Tier[] }) {
  const W = 360
  const H = 150
  const top = 14
  const colW = (W - 40) / 7
  const yFor = (p: number) => top + (p / 100) * (H - top - 22)
  return (
    <svg className="chart divelog" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Graf ponoru po kolech">
      {[0, 25, 50, 75, 100].map((p) => (
        <g key={p}>
          <line x1={30} x2={W - 4} y1={yFor(p)} y2={yFor(p)} className="grid" />
          <text x={2} y={yFor(p) + 3} className="tick">
            {p ? '−' + p : '0'}
          </text>
        </g>
      ))}
      {Array.from({ length: 7 }, (_, i) => {
        const t = tiers[i]
        const cx = 34 + i * colW + colW / 2
        return (
          <g key={i}>
            {t !== undefined && t > 0 && <rect x={cx - 7} y={yFor(0)} width={14} height={yFor(t) - yFor(0)} fill={TIERS[t].color} className="bar" style={{ animationDelay: i * 80 + 'ms' }} />}
            {t === 0 && <text x={cx} y={yFor(0) + 12} textAnchor="middle" className="tick miss">×</text>}
            <text x={cx} y={H - 4} textAnchor="middle" className="tick">
              {i + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
