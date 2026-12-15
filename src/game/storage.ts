import { useSyncExternalStore } from 'react'
import type { Tier } from '../data/world'

export type Mode = 'daily' | 'archive' | 'unlimited'

export interface RoundRecord {
  qid: string
  input: string // co hráč napsal (poslední pokus)
  canonical: string | null // uznaná odpověď
  tier: Tier
  fuzzy: boolean
  timeMs: number
  tries: number
}

export interface GameRecord {
  id: string // "d12", "a7", "u-1734…"
  mode: Mode
  day: number // u nekonečného režimu 0
  qids: string[]
  rounds: RoundRecord[]
  startedAt: number
  finishedAt?: number
  /** Kolo, které právě běží (kvůli obnovení stránky uprostřed kola). */
  activeRound?: number
  /** Tvorové odemčení touto hrou. */
  unlocked?: string[]
  /** Denní hra už je na serveru. */
  synced?: boolean
}

export interface Report {
  qid: string
  text: string
  kind: 'missing' | 'wrong'
  at: number
  sent?: boolean
}

export interface State {
  v: 1
  games: Record<string, GameRecord>
  unlimitedCount: number
  settings: { sound: boolean; music: boolean; avatar: string; reduceMotion: boolean }
  ratings: Record<string, number>
  suggestions: { text: string; at: number; sent?: boolean }[]
  /** Komentáře ke dnům (stejné klíče jako ratings). */
  ratingComments?: Record<string, string>
  /** Hodnocení a komentáře, které už jsou na serveru. */
  ratingsSent?: string[]
  /** Odkud se hráč o hře dozvěděl. */
  source?: { id: string; detail?: string; sent?: boolean }
  reports: Report[]
  creatures: Record<string, number> // id → kdy získáno
  seenCreatures: string[]
}

const KEY = 'kirk-za-milion-v1'

function fresh(): State {
  return {
    v: 1,
    games: {},
    unlimitedCount: 0,
    settings: {
      sound: true,
      music: false,
      avatar: 'kurzor',
      reduceMotion: false,
    },
    ratings: {},
    suggestions: [],
    reports: [],
    creatures: {},
    seenCreatures: [],
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const parsed = JSON.parse(raw) as State
    const base = fresh()
    return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings } }
  } catch {
    return fresh()
  }
}

let state: State = load()
const listeners = new Set<() => void>()

export function getState(): State {
  return state
}

export function update(fn: (s: State) => State | void) {
  const draft = structuredClone(state)
  const res = fn(draft)
  state = res ?? draft
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* plné úložiště – hra jede dál v paměti */
  }
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, getState)
}

// --- odvozené hodnoty ---

export function total(g: GameRecord): number {
  return g.rounds.reduce((s, r) => s + r.tier, 0)
}

export function dailyGames(s: State): GameRecord[] {
  return Object.values(s.games)
    .filter((g) => g.mode === 'daily' && g.finishedAt)
    .sort((a, b) => a.day - b.day)
}

export function finishedGames(s: State): GameRecord[] {
  return Object.values(s.games)
    .filter((g) => g.finishedAt)
    .sort((a, b) => a.startedAt - b.startedAt)
}

/** Aktuální série (počítá i dnešek, pokud je odehraný; jinak končí včerejškem). */
export function currentStreak(s: State, today: number): number {
  const days = new Set(dailyGames(s).map((g) => g.day))
  let d = days.has(today) ? today : today - 1
  let n = 0
  while (days.has(d)) {
    n++
    d--
  }
  return n
}

export function bestStreak(s: State): number {
  const days = dailyGames(s)
    .map((g) => g.day)
    .sort((a, b) => a - b)
  let best = 0
  let run = 0
  let prev = -10
  for (const d of days) {
    run = d === prev + 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}
