import { QUESTIONS, TOPICS, type TopicId } from '../data/questions'
import { layerAt } from '../data/world'
import { bestStreak, finishedGames, total, type GameRecord, type State } from './storage'

const qById = new Map(QUESTIONS.map((q) => [q.id, q]))

export interface PlayerType {
  name: string
  line: string
  why: string
}

function mean(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0
}
function std(xs: number[]) {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
}

/** Typ hráče podle posledních 28 dní (denní hra a archiv). */
export function playerType(s: State): PlayerType | null {
  const since = Date.now() - 28 * 86_400_000
  const games = finishedGames(s).filter((g) => g.mode !== 'unlimited' && g.startedAt >= since)
  if (games.length < 3) return null
  const rounds = games.flatMap((g) => g.rounds)
  const totals = games.map(total)
  const avgRound = mean(rounds.map((r) => r.tier))
  const share10 = rounds.filter((r) => r.tier === 10).length / rounds.length
  const answered = rounds.filter((r) => r.tier > 0)
  const avgTime = mean(answered.map((r) => r.timeMs)) / 1000
  const hours = games.map((g) => new Date(g.startedAt).getHours())
  const night = hours.filter((h) => h >= 22 || h < 4).length / hours.length
  const morning = hours.filter((h) => h >= 4 && h < 8).length / hours.length
  const sd = std(totals)
  const timeouts = rounds.filter((r) => r.tier === 0).length / rounds.length

  if (avgRound >= 45)
    return { name: 'Kernel hacker', line: 'Píšeš věci, na které by nikdo nepřišel. Jsi doma v nejnižších vrstvách.', why: `Průměrně ${Math.round(avgRound)} b za kolo.` }
  if (sd >= 110 || timeouts >= 0.2)
    return { name: 'Deploy v pátek', line: 'Všechno, nebo nic. Jednou prázdný commit, jindy perla.', why: `Skóre ti skáče od ${Math.min(...totals)} do ${Math.max(...totals)}.` }
  if (avgTime > 0 && avgTime < 7)
    return { name: 'Hotfix', line: 'Odpovídáš dřív, než dočteš otázku. Rychlost před hloubkou.', why: `Odpovídáš průměrně za ${avgTime.toFixed(1).replace('.', ',')} s.` }
  if (avgTime > 17)
    return { name: 'Code reviewer', line: 'Nejdřív všechno pročteš, pak teprve napíšeš. Z hodin vyždímáš každou vteřinu.', why: `Na odpověď si necháváš průměrně ${Math.round(avgTime)} s.` }
  if (night >= 0.6)
    return { name: 'Noční build', line: 'Nejlíp ti to myslí, když ostatní spí a servery mají klid.', why: 'Většinou hraješ po desáté večer.' }
  if (morning >= 0.6)
    return { name: 'Ranní standup', line: 'Ponor ještě před první kávou. Trochu podezřelé, ale budiž.', why: 'Většinou hraješ před osmou ráno.' }
  if (share10 >= 0.55)
    return { name: 'Stack Overflow', line: 'Píšeš to, co by napsal každý. A ono to funguje.', why: `${Math.round(share10 * 100)} % odpovědí za 10 b.` }
  if (sd < 40)
    return { name: 'LTS verze', line: 'Každý den skoro stejně hluboko. Stabilní jako dlouhodobá podpora.', why: `Skóre skoro pořád kolem ${Math.round(mean(totals))}.` }
  return { name: 'Full-stack', line: 'Trochu z povrchu, trochu z hloubky. Nic nepřevažuje.', why: `${games.length} her za poslední 4 týdny.` }
}

export interface Badge {
  id: string
  name: string
  how: string
  earned: boolean
}

export function badges(s: State): Badge[] {
  const games = finishedGames(s)
  const rounds = games.flatMap((g) => g.rounds)
  const deepest = Math.max(0, ...games.map(total))
  const best = bestStreak(s)
  const archive = games.filter((g) => g.mode === 'archive').length
  return [
    { id: 'first', name: 'Initial commit', how: 'Dohraj první hru.', earned: games.length > 0 },
    { id: 'week', name: 'Týdenní sprint', how: 'Hraj 7 dní v řadě.', earned: best >= 7 },
    { id: 'month', name: 'Release měsíce', how: 'Hraj 30 dní v řadě.', earned: best >= 30 },
    { id: 'architect', name: 'Architekt', how: 'Získej odpověď za 85 bodů.', earned: rounds.some((r) => r.tier >= 85) },
    { id: 'pearl', name: 'Perla', how: 'Získej odpověď za 100 bodů.', earned: rounds.some((r) => r.tier === 100) },
    { id: 'db', name: 'DBA', how: 'Dostaň se do vrstvy Databáze.', earned: deepest >= 250 },
    { id: 'kernel', name: 'Ring 0', how: 'Dostaň se do vrstvy Kernel.', earned: deepest >= 410 },
    { id: 'silicon', name: 'Na dně stacku', how: 'Dostaň se do vrstvy Křemík.', earned: deepest >= 650 },
    { id: 'fullstack', name: 'Plný stack', how: 'Ve všech 7 kolech aspoň 30 bodů.', earned: games.some((g) => g.rounds.length === 7 && g.rounds.every((r) => r.tier >= 30)) },
    { id: 'archive', name: 'Archivář', how: 'Dohraj 3 dny z archivu.', earned: archive >= 3 },
    { id: 'infinite', name: 'while(true)', how: 'Dohraj 10 her v nekonečném režimu.', earned: s.unlimitedCount >= 10 },
    { id: 'reporter', name: 'Bug report', how: 'Nahlas chybějící odpověď.', earned: s.reports.length > 0 },
    { id: 'critic', name: 'Code review', how: 'Ohodnoť hru.', earned: Object.keys(s.ratings).length > 0 },
  ]
}

export interface TopicStat {
  topic: TopicId
  name: string
  rounds: number
  avg: number
}

export function topicStats(s: State): TopicStat[] {
  const acc = new Map<TopicId, number[]>()
  for (const g of finishedGames(s)) {
    for (const r of g.rounds) {
      const q = qById.get(r.qid)
      if (!q) continue
      const list = acc.get(q.topic) ?? []
      list.push(r.tier)
      acc.set(q.topic, list)
    }
  }
  return [...acc.entries()]
    .map(([topic, pts]) => ({ topic, name: TOPICS[topic], rounds: pts.length, avg: mean(pts) }))
    .sort((a, b) => b.avg - a.avg)
}

export interface Logbook {
  played: number
  avg: number
  best: number
  bestStreak: number
}

export function logbook(s: State): Logbook {
  const daily = finishedGames(s).filter((g) => g.mode === 'daily')
  const totals = daily.map(total)
  return {
    played: daily.length,
    avg: Math.round(mean(totals)),
    best: Math.max(0, ...totals),
    bestStreak: bestStreak(s),
  }
}

// --- měsíční souhrn (Wrapped) ---

export interface MonthSummary {
  year: number
  month: number // 0–11
  games: GameRecord[]
  totalPoints: number
  bestGame: GameRecord | null
  deepestLayer: string
  bestAnswer: { text: string; tier: number; q: string } | null
  longestRun: number
  topTopic: string | null
  weakTopic: string | null
  timeouts: number
  copyPaste: number
  firstAnswer: { text: string; tier: number } | null
}

export function monthSummary(s: State, year: number, month: number): MonthSummary {
  const games = finishedGames(s).filter((g) => {
    const d = new Date(g.startedAt)
    return d.getFullYear() === year && d.getMonth() === month && g.mode !== 'unlimited'
  })
  const rounds = games.flatMap((g) => g.rounds.map((r) => ({ ...r, q: qById.get(r.qid)?.q ?? '' })))
  const bestGame = games.reduce<GameRecord | null>((b, g) => (!b || total(g) > total(b) ? g : b), null)
  const bestRound = rounds.filter((r) => r.canonical).sort((a, b) => b.tier - a.tier)[0]
  const days = [...new Set(games.filter((g) => g.mode === 'daily').map((g) => g.day))].sort((a, b) => a - b)
  let run = 0
  let longest = 0
  days.forEach((d, i) => {
    run = i > 0 && d === days[i - 1] + 1 ? run + 1 : 1
    longest = Math.max(longest, run)
  })
  const topics = new Map<string, number[]>()
  for (const r of rounds) {
    const t = qById.get(r.qid)?.topic
    if (!t) continue
    const l = topics.get(TOPICS[t]) ?? []
    l.push(r.tier)
    topics.set(TOPICS[t], l)
  }
  const ranked = [...topics.entries()].filter(([, l]) => l.length >= 2).sort((a, b) => mean(b[1]) - mean(a[1]))
  const first = rounds.find((r) => r.canonical)
  return {
    year,
    month,
    games,
    totalPoints: games.reduce((a, g) => a + total(g), 0),
    bestGame,
    deepestLayer: bestGame ? layerAt(total(bestGame)).name : 'UI',
    bestAnswer: bestRound ? { text: bestRound.canonical!, tier: bestRound.tier, q: bestRound.q } : null,
    longestRun: longest,
    topTopic: ranked[0]?.[0] ?? null,
    weakTopic: ranked.length > 1 ? ranked[ranked.length - 1][0] : null,
    timeouts: rounds.filter((r) => r.tier === 0).length,
    copyPaste: rounds.filter((r) => r.tier === 15).length,
    firstAnswer: first ? { text: first.canonical!, tier: first.tier } : null,
  }
}
