// Převezme otázky ze soukromého repozitáře se slovníky (../Kirk-za-Milion-data, nebo cesta v KIRK_DATA) a:
//  1. přidá odpovědi schválené v adminu (additions.json v datovém repozitáři) a zkontroluje slovníky,
//  2. zapíše veřejný seznam otázek BEZ odpovědí do src/data/questions.ts,
//  3. doplní rozpis dnů v src/data/schedule.json – dny do zítřka včetně se nikdy nemění,
//  4. vygeneruje seed.sql pro Supabase do soukromého repozitáře (slovníky nesmí do veřejného).
// Spuštění: npm run data:sync

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROUNDS, dayNumber } from '../src/game/daily'
import { TOPIC_IDS, applyAdditions, buildSchedule, buildSeed, validate, type Addition, type FullQuestion } from './data-lib'

const DAYS_AHEAD = 365

const dataDir = resolve(process.env.KIRK_DATA ?? '../Kirk-za-Milion-data')
if (!existsSync(resolve(dataDir, 'questions.ts'))) {
  console.error(`Nenašel jsem ${dataDir}/questions.ts. Naklonuj soukromý repozitář se slovníky vedle hry, nebo nastav KIRK_DATA.`)
  process.exit(1)
}
const mod = (await import(pathToFileURL(resolve(dataDir, 'questions.ts')).href)) as {
  QUESTIONS: FullQuestion[]
  LEAKED?: string[]
}
const LEAKED = mod.LEAKED ?? []

// --- 1. přírůstky z adminu a kontrola ------------------------------------------------

const additionsPath = resolve(dataDir, 'additions.json')
const additions: Addition[] = existsSync(additionsPath) ? JSON.parse(readFileSync(additionsPath, 'utf8')) : []
const merged = applyAdditions(mod.QUESTIONS, additions)
const QUESTIONS = merged.questions
const problems = [...merged.problems, ...validate(QUESTIONS)]
if (problems.length) {
  problems.forEach((p) => console.log(p))
  console.log(`${problems.length} problémů ve slovnících, nic jsem nezapsal.`)
  process.exit(1)
}

// --- 2. veřejný seznam otázek -----------------------------------------------------

const lit = (s: string) => JSON.stringify(s)
// Sada otázek: „volume“ = počet sad (questions-N.ts) v datovém repozitáři, hash = otisk otázek i slovníků.
const volume = readdirSync(dataDir).filter((f) => /^questions-\d+\.ts$/.test(f)).length
const setHash = createHash('sha256').update(JSON.stringify(QUESTIONS)).digest('hex').slice(0, 7)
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

/** Sada otázek: počet sad v datovém repozitáři a otisk otázek i slovníků. */
export const QUESTION_SET = { volume: ${volume}, hash: ${lit(setHash)} }
`,
)

// --- 3. rozpis dnů ---------------------------------------------------------------

const schedulePath = 'src/data/schedule.json'
const old: string[][] = existsSync(schedulePath) ? JSON.parse(readFileSync(schedulePath, 'utf8')) : []
const plan = buildSchedule(QUESTIONS, old, dayNumber(), DAYS_AHEAD, LEAKED)
if (plan.problems.length) {
  plan.problems.forEach((p) => console.log(p))
  process.exit(1)
}
writeFileSync(schedulePath, JSON.stringify(plan.schedule) + '\n')

// --- 4. seed pro Supabase ------------------------------------------------------

const seed = buildSeed(QUESTIONS, plan.schedule)
writeFileSync(resolve(dataDir, 'seed.sql'), seed.sql)

const fresh = plan.schedule.length - plan.frozen
console.log(
  `${QUESTIONS.length} otázek, ${seed.answers} odpovědí, ${seed.keys} klíčů. Přírůstky z adminu: ${merged.applied} nových z ${additions.length}. Rozpis: ${plan.frozen} dní beze změny + ${fresh} nových (do dne #${plan.schedule.length}).`,
)
console.log(`Bez opakování vydrží ${Math.floor(QUESTIONS.length / ROUNDS)} dní. Seed: ${resolve(dataDir, 'seed.sql')}`)
