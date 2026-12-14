// Převezme otázky ze soukromého repozitáře se slovníky (../Kirk-za-Milion-data, nebo cesta v KIRK_DATA) a:
//  1. zkontroluje slovníky (duplicity, chybějící úrovně, témata),
//  2. zapíše veřejný seznam otázek BEZ odpovědí do src/data/questions.ts,
//  3. doplní rozpis dnů v src/data/schedule.json – dny do zítřka včetně se nikdy nemění,
//  4. vygeneruje seed.sql pro Supabase do soukromého repozitáře (slovníky nesmí do veřejného).
// Spuštění: npm run data:sync

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { normalize } from '../src/game/match'
import { ROUNDS, dayNumber, hashString, rng, shuffle } from '../src/game/daily'

interface FullQuestion {
  id: string
  q: string
  topic: string
  num?: boolean
  keys?: boolean
  t: Record<number, string | undefined>
}

const TOPIC_IDS = ['jazyky', 'web', 'systemy', 'site', 'hardware', 'lide', 'kultura', 'data', 'bezpecnost', 'nastroje']
const TIERS = [10, 15, 30, 60, 85, 100] as const
const DAYS_AHEAD = 365
const MAX_PER_TOPIC = 2

const dataDir = resolve(process.env.KIRK_DATA ?? '../Kirk-za-Milion-data')
if (!existsSync(resolve(dataDir, 'questions.ts'))) {
  console.error(`Nenašel jsem ${dataDir}/questions.ts. Naklonuj soukromý repozitář se slovníky vedle hry, nebo nastav KIRK_DATA.`)
  process.exit(1)
}
const { QUESTIONS, LEAKED = [] } = (await import(pathToFileURL(resolve(dataDir, 'questions.ts')).href)) as {
  QUESTIONS: FullQuestion[]
  LEAKED?: string[]
}

// --- 1. kontrola --------------------------------------------------------------

interface Entry {
  canonical: string
  aliases: string[]
  tier: number
  rank: number
}

function entries(q: FullQuestion): Entry[] {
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

let problems = 0
const problem = (msg: string) => (console.log(msg), problems++)
const ids = new Set<string>()
for (const q of QUESTIONS) {
  if (ids.has(q.id)) problem(`[${q.id}] duplicitní id otázky`)
  ids.add(q.id)
  if (!TOPIC_IDS.includes(q.topic)) problem(`[${q.id}] neznámé téma ${q.topic}`)
  for (const tier of TIERS) if (tier !== 15 && !q.t[tier]) problem(`[${q.id}] chybí úroveň ${tier}`)
  const seen = new Map<string, string>()
  const canon = new Set<string>()
  for (const e of entries(q)) {
    if (canon.has(e.canonical)) problem(`[${q.id}] kanonický tvar „${e.canonical}“ je tam dvakrát`)
    canon.add(e.canonical)
    for (const alias of e.aliases) {
      const k = normalize(alias, q)
      if (!k) {
        problem(`[${q.id}] prázdný klíč pro „${alias}“`)
        continue
      }
      const prev = seen.get(k)
      if (prev && prev !== e.canonical) problem(`[${q.id}] „${alias}“ (${e.tier}) koliduje s „${prev}“`)
      seen.set(k, e.canonical)
    }
  }
}
if (problems) {
  console.log(`${problems} problémů ve slovnících, nic jsem nezapsal.`)
  process.exit(1)
}

// --- 2. veřejný seznam otázek -----------------------------------------------------

const lit = (s: string) => JSON.stringify(s)
const meta = QUESTIONS.map((q) => {
  const extra = (q.num ? ', num: true' : '') + (q.keys ? ', keys: true' : '')
  return `  { id: ${lit(q.id)}, q: ${lit(q.q)}, topic: ${lit(q.topic)}${extra} },`
})
writeFileSync(
  'src/data/questions.ts',
  `// Vygenerováno skriptem scripts/data-sync.ts – needitovat ručně.
// Jen texty otázek. Slovníky odpovědí jsou v soukromém repozitáři a na serveru.

export type TopicId = ${TOPIC_IDS.map((t) => `'${t}'`).join(' | ')}

export const TOPICS: Record<TopicId, string> = {
  jazyky: 'Jazyky a kód',
  web: 'Web',
  systemy: 'Systémy',
  site: 'Sítě',
  hardware: 'Hardware',
  lide: 'Firmy a lidé',
  kultura: 'Hry a kultura',
  data: 'Data',
  bezpecnost: 'Bezpečnost',
  nastroje: 'Nástroje',
}

export interface QuestionDef {
  id: string
  q: string
  topic: TopicId
  /** Odpověď je číslo – z textu se vezme první číslo. */
  num?: boolean
  /** Klávesové zkratky – ignoruje se "+", "-" a mezery. */
  keys?: boolean
}

export const QUESTIONS: QuestionDef[] = [
${meta.join('\n')}
]
`,
)

// --- 3. rozpis dnů ---------------------------------------------------------------

const schedulePath = 'src/data/schedule.json'
const old: string[][] = existsSync(schedulePath) ? JSON.parse(readFileSync(schedulePath, 'utf8')) : []
const today = dayNumber()
// Uplynulé dny, dnešek a zítřek už mohl někdo hrát – ty zůstávají, jak byly.
const frozen = old.slice(0, Math.min(old.length, today + 1))
for (const day of frozen) for (const id of day) if (!ids.has(id)) problem(`rozpis: otázka ${id} z odehraného dne už neexistuje`)
if (problems) process.exit(1)

// Otázky se slovníkem ve veřejné historii gitu se tváří jako „použité před dnem 1“, takže jdou až za nové.
const lastUsed = new Map<string, number>(LEAKED.map((id) => [id, 0]))
frozen.forEach((day, i) => day.forEach((id) => lastUsed.set(id, i + 1)))
const topicOf = new Map(QUESTIONS.map((q) => [q.id, q.topic]))
const schedule = frozen.slice()
for (let day = frozen.length + 1; day <= today + DAYS_AHEAD; day++) {
  // Nejdéle nepoužité otázky první (nikdy nepoužité úplně první), v rámci stejného stáří náhodně.
  const order = shuffle(QUESTIONS.map((q) => q.id), rng(hashString('rozpis-' + day))).sort(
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
writeFileSync(schedulePath, JSON.stringify(schedule) + '\n')

// --- 4. seed pro Supabase ------------------------------------------------------

// Odhad podílu hráčů na odpověď (dokud není dost skutečných her). Stejný model jako dřív v prohlížeči.
const MISS_RATE = 0.08
const TIER_SHARE: Record<number, number> = { 10: 0.42, 15: 0.05, 30: 0.27, 60: 0.15, 85: 0.08, 100: 0.03 }
function estimates(list: Entry[]): Map<Entry, number> {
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
const sql: string[] = ['-- Vygenerováno skriptem scripts/data-sync.ts (veřejný repozitář hry) – needitovat ručně.', 'begin;']
let nAnswers = 0
let nKeys = 0
for (const q of QUESTIONS) {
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
  // Odehrané dny (a dnešek) server nikdy nepřepíše, i kdyby se rozpis v souboru změnil.
  sql.push(
    `insert into public.schedule (day, idx, qid) values\n  ${rows.slice(i, i + 700).join(',\n  ')}\non conflict (day, idx) do update set qid = excluded.qid where public.schedule.day > public.current_day();`,
  )
}
sql.push(`delete from public.schedule where day > ${schedule.length} and day > public.current_day();`)
sql.push('commit;', '')
writeFileSync(resolve(dataDir, 'seed.sql'), sql.join('\n'))

const fresh = schedule.length - frozen.length
console.log(
  `${QUESTIONS.length} otázek, ${nAnswers} odpovědí, ${nKeys} klíčů. Rozpis: ${frozen.length} dní beze změny + ${fresh} nových (do dne #${schedule.length}).`,
)
console.log(`Bez opakování vydrží ${Math.floor(QUESTIONS.length / ROUNDS)} dní. Seed: ${resolve(dataDir, 'seed.sql')}`)
