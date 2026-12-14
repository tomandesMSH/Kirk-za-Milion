// Odhad statistik hráčů.
// Dokud hra nemá server, četnost odpovědí se odhaduje z úrovně a pořadí ve slovníku.
// Všude v UI se proto označuje jako „odhad“.

import type { QuestionDef } from '../data/questions'
import type { Tier } from '../data/world'
import { dictionary, type Answer } from './match'
import { hashString, rng } from './daily'

const MISS_RATE = 0.08
const TIER_SHARE: Record<Exclude<Tier, 0>, number> = {
  10: 0.42,
  15: 0.05,
  30: 0.27,
  60: 0.15,
  85: 0.08,
  100: 0.03,
}

const freqCache = new Map<string, Map<Answer, number>>()

function frequencies(q: QuestionDef): Map<Answer, number> {
  const hit = freqCache.get(q.id)
  if (hit) return hit
  const d = dictionary(q)
  const out = new Map<Answer, number>()
  const byTier = new Map<number, Answer[]>()
  for (const a of d.answers) {
    const list = byTier.get(a.tier) ?? []
    list.push(a)
    byTier.set(a.tier, list)
  }
  // Pokud otázka nemá úroveň 15, její podíl připadne nejběžnějším odpovědím.
  const shares = { ...TIER_SHARE }
  if (!byTier.has(15)) shares[10] += shares[15]
  for (const [tier, list] of byTier) {
    const w = list.map((a) => 1 / Math.pow(a.rank + 1, 0.9))
    const sum = w.reduce((x, y) => x + y, 0)
    list.forEach((a, i) => out.set(a, ((1 - MISS_RATE) * shares[tier as Exclude<Tier, 0>] * w[i]) / sum))
  }
  freqCache.set(q.id, out)
  return out
}

/** Podíl hráčů (0–1), kteří napsali stejnou odpověď. */
export function answerShare(q: QuestionDef, a: Answer): number {
  return frequencies(q).get(a) ?? 0
}

export function mostCommon(q: QuestionDef): { answer: Answer; share: number } {
  const f = frequencies(q)
  let best: Answer | null = null
  let bestShare = -1
  for (const [a, s] of f) if (s > bestShare) ((best = a), (bestShare = s))
  return { answer: best!, share: bestShare }
}

export function pearl(q: QuestionDef): Answer {
  const d = dictionary(q)
  return d.answers.find((a) => a.tier === 100) ?? d.answers[d.answers.length - 1]
}

export function playersOnDay(day: number): number {
  return 1800 + day * 40 + (hashString('hraci-' + day) % 600)
}

export function formatShare(share: number): string {
  const pct = share * 100
  if (pct >= 10) return Math.round(pct) + ' %'
  if (pct >= 1) return pct.toFixed(1).replace('.', ',') + ' %'
  return pct.toFixed(2).replace('.', ',') + ' %'
}

// --- rozložení skóre (Monte Carlo) ---

export interface Distribution {
  totals: Float64Array
  histogram: number[]
  binSize: number
}

const distCache = new Map<string, Distribution>()

export function distribution(seedKey: string, qs: QuestionDef[]): Distribution {
  const key = seedKey + ':' + qs.map((q) => q.id).join(',')
  const hit = distCache.get(key)
  if (hit) return hit
  const rand = rng(hashString('dist-' + key))
  const tables = qs.map((q) => {
    const entries = [...frequencies(q).entries()]
    const cum: number[] = []
    let acc = 0
    for (const [, s] of entries) cum.push((acc += s))
    return { pts: entries.map(([a]) => a.tier as number), cum }
  })
  const N = 3000
  const totals = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    // Hráči nejsou nezávislí: silnější hráč má větší šanci na vzácnou odpověď.
    const skill = rand() * 0.8
    let total = 0
    for (const t of tables) {
      if (rand() < MISS_RATE) continue
      // Posun směrem ke konci tabulky = ke vzácnějším odpovědím.
      const u = 1 - Math.pow(1 - rand(), 1 + skill)
      const r = u * (1 - MISS_RATE)
      const j = t.cum.findIndex((c) => r < c)
      total += t.pts[j >= 0 ? j : t.pts.length - 1]
    }
    totals[i] = total
  }
  totals.sort()
  const binSize = 20
  const histogram = new Array(Math.ceil(700 / binSize) + 1).fill(0)
  for (const t of totals) histogram[Math.min(histogram.length - 1, Math.floor(t / binSize))]++
  const d = { totals, histogram, binSize }
  distCache.set(key, d)
  return d
}

/** Kolik procent hráčů má horší skóre. */
export function percentileBelow(d: Distribution, score: number): number {
  let lo = 0
  let hi = d.totals.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (d.totals[mid] < score) lo = mid + 1
    else hi = mid
  }
  return Math.round((lo / d.totals.length) * 100)
}
