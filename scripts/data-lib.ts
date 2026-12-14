// Čisté funkce pro práci se slovníky: kontrola, přírůstky z adminu, rozpis dnů a seed pro Supabase.
// Používá je scripts/data-sync.ts a testy.

import { normalize } from '../src/game/match'
import { ROUNDS, hashString, rng, shuffle } from '../src/game/daily'

export interface FullQuestion {
  id: string
  q: string
  topic: string
  num?: boolean
  keys?: boolean
  t: Record<number, string | undefined>
}

/** Odpověď přidaná v adminu (export z #/admin → additions.json v datovém repozitáři). */
export interface Addition {
  qid: string
  /** Text nové odpovědi, nebo aliasu. */
  canonical: string
  tier: number
  /** Když je vyplněno, jde o alias k téhle existující odpovědi. */
  alias_of?: string | null
}

export interface Entry {
  canonical: string
  aliases: string[]
  tier: number
  rank: number
}

export const TOPIC_IDS = ['jazyky', 'web', 'systemy', 'site', 'hardware', 'lide', 'kultura', 'data', 'bezpecnost', 'nastroje']
export const TIERS = [10, 15, 30, 60, 85, 100] as const
export const MAX_PER_TOPIC = 2

export function entries(q: FullQuestion): Entry[] {
  const out: Entry[] = []
  for (const tier of TIERS) {
    const src = q.t[tier]
    if (!src) continue
    src
      .split(', ')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((e, rank) => {
        const aliases = e.split('|').map((p) => p.trim())
        out.push({ canonical: aliases[0], aliases, tier, rank })
      })
  }
  return out
}

/** Seznam problémů ve slovnících (prázdný = v pořádku). */
export function validate(questions: FullQuestion[]): string[] {
  const out: string[] = []
  const ids = new Set<string>()
  for (const q of questions) {
    if (ids.has(q.id)) out.push(`[${q.id}] duplicitní id otázky`)
    ids.add(q.id)
    if (!TOPIC_IDS.includes(q.topic)) out.push(`[${q.id}] neznámé téma ${q.topic}`)
    for (const tier of TIERS) if (tier !== 15 && !q.t[tier]) out.push(`[${q.id}] chybí úroveň ${tier}`)
    const seen = new Map<string, string>()
    const canon = new Set<string>()
    for (const e of entries(q)) {
      if (canon.has(e.canonical)) out.push(`[${q.id}] kanonický tvar „${e.canonical}“ je tam dvakrát`)
      canon.add(e.canonical)
      for (const alias of e.aliases) {
        const k = normalize(alias, q)
        if (!k) {
          out.push(`[${q.id}] prázdný klíč pro „${alias}“`)
          continue
        }
        const prev = seen.get(k)
        if (prev && prev !== e.canonical) out.push(`[${q.id}] „${alias}“ (${e.tier}) koliduje s „${prev}“`)
        seen.set(k, e.canonical)
      }
    }
  }
  return out
}

/**
 * Vrátí kopii otázek s přírůstky z adminu. Nová odpověď jde na konec své úrovně, alias se připojí přes „|“.
 * Co už ve slovníku je (stejný normalizovaný klíč), se přeskočí, takže opakované použití nic nezdvojí.
 */
export function applyAdditions(questions: FullQuestion[], additions: Addition[]): { questions: FullQuestion[]; applied: number; problems: string[] } {
  const out = questions.map((q) => ({ ...q, t: { ...q.t } }))
  const byId = new Map(out.map((q) => [q.id, q]))
  const problems: string[] = []
  let applied = 0
  for (const a of additions) {
    const q = byId.get(a.qid)
    if (!q) {
      problems.push(`přírůstek „${a.canonical}“: otázka ${a.qid} neexistuje`)
      continue
    }
    const text = a.canonical.replace(/[,|]/g, ' ').replace(/\s+/g, ' ').trim()
    const key = normalize(text, q)
    if (!key) continue
    if (entries(q).some((e) => e.aliases.some((al) => normalize(al, q) === key))) continue
    if (a.alias_of) {
      let found = false
      for (const tier of TIERS) {
        const src = q.t[tier]
        if (!src) continue
        const parts = src.split(', ')
        const i = parts.findIndex((p) => p.split('|')[0].trim() === a.alias_of)
        if (i < 0) continue
        parts[i] = parts[i] + '|' + text
        q.t[tier] = parts.join(', ')
        found = true
        break
      }
      if (!found) problems.push(`[${a.qid}] alias „${text}“: odpověď „${a.alias_of}“ neexistuje`)
      else applied++
    } else {
      if (!(TIERS as readonly number[]).includes(a.tier)) {
        problems.push(`[${a.qid}] „${text}“: neplatná úroveň ${a.tier}`)
        continue
      }
      q.t[a.tier] = q.t[a.tier] ? q.t[a.tier] + ', ' + text : text
      applied++
    }
  }
  return { questions: out, applied, problems }
}

/**
 * Rozpis dnů: dny do `today + 1` (index < today + 1) z `old` zůstávají, další se doplní do `today + daysAhead`.
 * Nejdéle nepoužité otázky jdou první (nikdy nepoužité úplně první, uniklé `leaked` až za ně), max 2 na téma za den.
 */
export function buildSchedule(
  questions: Pick<FullQuestion, 'id' | 'topic'>[],
  old: string[][],
  today: number,
  daysAhead: number,
  leaked: string[] = [],
): { schedule: string[][]; frozen: number; problems: string[] } {
  const ids = new Set(questions.map((q) => q.id))
  const frozen = old.slice(0, Math.min(old.length, today + 1))
  const problems: string[] = []
  for (const day of frozen) for (const id of day) if (!ids.has(id)) problems.push(`rozpis: otázka ${id} z odehraného dne už neexistuje`)
  const lastUsed = new Map<string, number>(leaked.map((id) => [id, 0]))
  frozen.forEach((day, i) => day.forEach((id) => lastUsed.set(id, i + 1)))
  const topicOf = new Map(questions.map((q) => [q.id, q.topic]))
  const schedule = frozen.slice()
  for (let day = frozen.length + 1; day <= today + daysAhead; day++) {
    const order = shuffle(questions.map((q) => q.id), rng(hashString('rozpis-' + day))).sort(
      (a, b) => (lastUsed.get(a) ?? -1) - (lastUsed.get(b) ?? -1),
    )
    const pick: string[] = []
    const perTopic = new Map<string, number>()
    for (const id of order) {
      if (pick.length === ROUNDS) break
      const t = topicOf.get(id)!
      if ((perTopic.get(t) ?? 0) >= MAX_PER_TOPIC) continue
      pick.push(id)
      perTopic.set(t, (perTopic.get(t) ?? 0) + 1)
    }
    for (const id of order) if (pick.length < ROUNDS && !pick.includes(id)) pick.push(id)
    pick.forEach((id) => lastUsed.set(id, day))
    schedule.push(pick)
  }
  return { schedule, frozen: frozen.length, problems }
}

// Odhad podílu hráčů na odpověď (dokud není dost skutečných her).
const MISS_RATE = 0.08
const TIER_SHARE: Record<number, number> = { 10: 0.42, 15: 0.05, 30: 0.27, 60: 0.15, 85: 0.08, 100: 0.03 }
export function estimates(list: Entry[]): Map<Entry, number> {
  const out = new Map<Entry, number>()
  const shares = { ...TIER_SHARE }
  if (!list.some((a) => a.tier === 15)) shares[10] += shares[15]
  for (const tier of TIERS) {
    const tl = list.filter((a) => a.tier === tier)
    const w = tl.map((a) => 1 / Math.pow(a.rank + 1, 0.9))
    const sum = w.reduce((x, y) => x + y, 0)
    tl.forEach((a, i) => out.set(a, ((1 - MISS_RATE) * shares[tier] * w[i]) / sum))
  }
  return out
}

const sq = (s: string) => `'${s.replace(/'/g, "''")}'`

/** SQL seed: otázky, odpovědi, klíče a rozpis (odehrané dny server nikdy nepřepíše). */
export function buildSeed(questions: FullQuestion[], schedule: string[][]): { sql: string; answers: number; keys: number } {
  const sql: string[] = ['-- Vygenerováno skriptem scripts/data-sync.ts (veřejný repozitář hry) – needitovat ručně.', 'begin;']
  let nAnswers = 0
  let nKeys = 0
  for (const q of questions) {
    sql.push(
      `insert into public.questions (id, q, num, keys) values (${sq(q.id)}, ${sq(q.q)}, ${!!q.num}, ${!!q.keys}) on conflict (id) do update set q = excluded.q, num = excluded.num, keys = excluded.keys;`,
    )
    const list = entries(q)
    const est = estimates(list)
    nAnswers += list.length
    sql.push(`delete from public.answer_keys where qid = ${sq(q.id)};`)
    sql.push(`delete from public.answers where qid = ${sq(q.id)} and canonical not in (${list.map((a) => sq(a.canonical)).join(', ')});`)
    sql.push(
      `insert into public.answers (qid, canonical, tier, rank, est) values\n  ${list
        .map((a) => `(${sq(q.id)}, ${sq(a.canonical)}, ${a.tier}, ${a.rank}, ${est.get(a)!.toPrecision(4)})`)
        .join(',\n  ')}\non conflict (qid, canonical) do update set tier = excluded.tier, rank = excluded.rank, est = excluded.est;`,
    )
    const keys = new Map<string, string>()
    for (const a of list) for (const alias of a.aliases) keys.set(normalize(alias, q), a.canonical)
    nKeys += keys.size
    sql.push(
      `insert into public.answer_keys (qid, key, canonical) values\n  ${[...keys]
        .map(([k, c]) => `(${sq(q.id)}, ${sq(k)}, ${sq(c)})`)
        .join(',\n  ')};`,
    )
  }
  const rows = schedule.flatMap((qs, i) => qs.map((id, idx) => `(${i + 1}, ${idx}, ${sq(id)})`))
  for (let i = 0; i < rows.length; i += 700) {
    sql.push(
      `insert into public.schedule (day, idx, qid) values\n  ${rows.slice(i, i + 700).join(',\n  ')}\non conflict (day, idx) do update set qid = excluded.qid where public.schedule.day > public.current_day();`,
    )
  }
  sql.push(`delete from public.schedule where day > ${schedule.length} and day > public.current_day();`)
  sql.push('commit;', '')
  return { sql: sql.join('\n'), answers: nAnswers, keys: nKeys }
}
