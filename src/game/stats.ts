// Odhad statistik hráčů, dokud jich není dost na skutečná čísla.
// Odhad podílu každé odpovědi počítá data:sync ze slovníku (úroveň a pořadí) a posílá ho server.
// Všude v UI se proto označuje jako „odhad“.

import type { Answer } from './match'
import { hashString, rng } from './daily'

const MISS_RATE = 0.08

/** Odhadovaný podíl hráčů (0–1), kteří napsali stejnou odpověď. */
export function answerShare(a: Answer): number {
  return a.est
}

export function mostCommon(list: Answer[] | undefined): { answer: Answer; share: number } | null {
  if (!list?.length) return null
  const best = list.reduce((a, b) => (b.est > a.est ? b : a))
  return { answer: best, share: best.est }
}

export function pearl(list: Answer[] | undefined): Answer | null {
  if (!list?.length) return null
  return list.find((a) => a.tier === 100) ?? list[list.length - 1]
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

/** Odhad rozložení skóre z odhadů podílů. Null, dokud nejsou načtené všechny slovníky. */
export function distribution(seedKey: string, lists: (Answer[] | undefined)[]): Distribution | null {
  if (!lists.length || lists.some((l) => !l?.length)) return null
  const key = seedKey + ':' + lists.map((l) => l![0].canonical).join(',')
  const hit = distCache.get(key)
  if (hit) return hit
  const rand = rng(hashString('dist-' + key))
  const tables = lists.map((list) => {
    const cum: number[] = []
    let acc = 0
    for (const a of list!) cum.push((acc += a.est))
    return { pts: list!.map((a) => a.tier as number), cum }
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
