// Kontrola slovníků: duplicitní odpovědi v jedné otázce, prázdné úrovně, dost otázek.
import { QUESTIONS } from '../src/data/questions'
import { normalize } from '../src/game/match'
import { ROUNDS } from '../src/game/daily'

let problems = 0
const ids = new Set<string>()

for (const q of QUESTIONS) {
  if (ids.has(q.id)) {
    console.log(`[${q.id}] duplicitní id otázky`)
    problems++
  }
  ids.add(q.id)
  const seen = new Map<string, string>()
  for (const tier of [10, 15, 30, 60, 85, 100] as const) {
    const src = q.t[tier as keyof typeof q.t]
    if (!src) {
      if (tier !== 15) {
        console.log(`[${q.id}] chybí úroveň ${tier}`)
        problems++
      }
      continue
    }
    for (const entry of src.split(', ')) {
      for (const alias of entry.split('|')) {
        const k = normalize(alias, q)
        if (!k) {
          console.log(`[${q.id}] prázdný klíč pro „${alias}“`)
          problems++
          continue
        }
        const prev = seen.get(k)
        if (prev && prev !== entry) {
          console.log(`[${q.id}] „${alias}“ (${tier}) koliduje s „${prev}“`)
          problems++
        }
        seen.set(k, entry)
      }
    }
  }
}

console.log(`${QUESTIONS.length} otázek, ${Math.floor(QUESTIONS.length / ROUNDS)} dní bez opakování.`)
if (problems) {
  console.log(`${problems} problémů.`)
  process.exit(1)
}
console.log('Slovníky jsou v pořádku.')
