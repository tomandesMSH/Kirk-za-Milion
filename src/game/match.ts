import type { QuestionDef } from '../data/questions'
import type { Tier } from '../data/world'

export interface Answer {
  canonical: string
  aliases: string[]
  tier: Exclude<Tier, 0>
  /** Pořadí v rámci úrovně (0 = nejčastější). */
  rank: number
}

export interface Dictionary {
  q: QuestionDef
  answers: Answer[]
  byKey: Map<string, Answer>
}

const TIER_ORDER: Exclude<Tier, 0>[] = [10, 15, 30, 60, 85, 100]

export function normalize(raw: string, q?: Pick<QuestionDef, 'num' | 'keys'>): string {
  let s = raw.trim().toLowerCase()
  if (q?.num) {
    const m = s.match(/\d+/)
    return m ? String(Number(m[0])) : ''
  }
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  s = s.replace(/[’'`"„“”]/g, '')
  if (q?.keys) {
    s = s
      .replace(/control/g, 'ctrl')
      .replace(/command|⌘/g, 'cmd')
      .replace(/windows|super/g, 'win')
      .replace(/escape/g, 'esc')
      .replace(/delete/g, 'del')
      .replace(/[+\-\s]/g, '')
    return s
  }
  // Odstraníme oddělovače, ale necháme +, # a * (C++, C#, void*).
  s = s.replace(/[\s\-_./!:,()]/g, '')
  return s
}

const cache = new Map<string, Dictionary>()

export function dictionary(q: QuestionDef): Dictionary {
  const hit = cache.get(q.id)
  if (hit) return hit
  const answers: Answer[] = []
  const byKey = new Map<string, Answer>()
  for (const tier of TIER_ORDER) {
    const src = q.t[tier as keyof typeof q.t]
    if (!src) continue
    src
      .split(', ')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((entry, rank) => {
        const parts = entry.split('|').map((p) => p.trim())
        const a: Answer = { canonical: parts[0], aliases: parts, tier, rank }
        answers.push(a)
        for (const p of parts) {
          const k = normalize(p, q)
          if (k && !byKey.has(k)) byKey.set(k, a)
        }
      })
  }
  const d = { q, answers, byKey }
  cache.set(q.id, d)
  return d
}

function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const prev = new Array(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j
  for (let i = 1; i <= a.length; i++) {
    let cur = i
    let rowMin = cur
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      cur = Math.min(prev[j] + 1, cur + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev[j] = cur
      diag = tmp
      if (cur < rowMin) rowMin = cur
    }
    if (rowMin > max) return max + 1
  }
  return prev[b.length]
}

export interface MatchResult {
  answer: Answer
  fuzzy: boolean
}

export function match(q: QuestionDef, raw: string): MatchResult | null {
  const d = dictionary(q)
  const key = normalize(raw, q)
  if (!key) return null
  const exact = d.byKey.get(key)
  if (exact) return { answer: exact, fuzzy: false }
  if (q.num || q.keys || key.length < 5) return null
  const max = key.length >= 9 ? 2 : 1
  let best: Answer | null = null
  let bestDist = max + 1
  let tie = false
  for (const [k, a] of d.byKey) {
    if (k.length < 4) continue
    const dist = levenshtein(key, k, max)
    if (dist < bestDist) {
      best = a
      bestDist = dist
      tie = false
    } else if (dist === bestDist && best && best !== a) {
      tie = true
    }
  }
  if (best && bestDist <= max && !tie) return { answer: best, fuzzy: true }
  return null
}
