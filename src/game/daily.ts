import { QUESTIONS, type QuestionDef } from '../data/questions'
import SCHEDULE from '../data/schedule.json'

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

const byId = new Map(QUESTIONS.map((q) => [q.id, q]))

/**
 * Otázky pro daný den podle pevného rozpisu (src/data/schedule.json, plní ho npm run data:sync).
 * Odehrané dny se v rozpisu nikdy nemění, takže přidání otázek nerozbije archiv.
 */
export function questionsForDay(day: number): QuestionDef[] {
  const sched = SCHEDULE as string[][]
  if (day < 1 || !sched.length) return []
  // Za koncem rozpisu (nemělo by nastat, data:sync ho drží rok dopředu) jedeme dokola.
  const ids = sched[(day - 1) % sched.length]
  return ids.map((id) => byId.get(id)).filter((q): q is QuestionDef => !!q)
}

/** Otázky, které už byly v denní hře (jen ty smí do nekonečného režimu). */
export function publishedQuestions(today: number): QuestionDef[] {
  const ids = new Set((SCHEDULE as string[][]).slice(0, Math.max(0, today - 1)).flat())
  return QUESTIONS.filter((q) => ids.has(q.id))
}

/** Náhodná sada pro nekonečný režim z otázek, které už byly v denní hře. */
export function randomQuestions(seed: number, today: number): QuestionDef[] {
  return shuffle(publishedQuestions(today), rng(seed)).slice(0, ROUNDS)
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
