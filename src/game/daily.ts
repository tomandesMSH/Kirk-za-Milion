import { QUESTIONS, type QuestionDef } from '../data/questions'

export const ROUNDS = 7
export const ROUND_SECONDS = 25

/** První den hry (místní čas). Den #1. */
export const LAUNCH = { y: 2026, m: 12, d: 12 }

const DAY_MS = 86_400_000

function utcDay(y: number, m: number, d: number) {
  return Date.UTC(y, m - 1, d) / DAY_MS
}

/** Číslo dne podle místního kalendáře (1 = den spuštění). */
export function dayNumber(date = new Date()): number {
  const today = utcDay(date.getFullYear(), date.getMonth() + 1, date.getDate())
  return Math.floor(today - utcDay(LAUNCH.y, LAUNCH.m, LAUNCH.d)) + 1
}

export function dateOfDay(day: number): Date {
  const base = new Date(LAUNCH.y, LAUNCH.m - 1, LAUNCH.d)
  base.setDate(base.getDate() + day - 1)
  return base
}

export function formatDay(day: number): string {
  const d = dateOfDay(day)
  return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })
}

// --- deterministický generátor ---

export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Otázky pro daný den. Zásobník se prochází v cyklech, každý cyklus jinak zamíchaný. */
export function questionsForDay(day: number): QuestionDef[] {
  const n = QUESTIONS.length
  const perCycle = Math.floor(n / ROUNDS)
  const cycle = Math.floor((day - 1) / perCycle)
  const idx = (day - 1) % perCycle
  const order = shuffle(QUESTIONS, rng(hashString('cyklus-' + cycle)))
  return order.slice(idx * ROUNDS, idx * ROUNDS + ROUNDS)
}

/** Náhodná sada pro nekonečný režim (bez dnešních otázek). */
export function randomQuestions(seed: number, exclude: string[] = []): QuestionDef[] {
  const pool = QUESTIONS.filter((q) => !exclude.includes(q.id))
  return shuffle(pool, rng(seed)).slice(0, ROUNDS)
}

export function msToMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':')
}
