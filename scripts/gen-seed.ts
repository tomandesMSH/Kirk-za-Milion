// Vygeneruje supabase/seed.sql: otázky, slovníky (uznané odpovědi s úrovní) a rozpis dnů.
// Spusť po každé změně otázek: npm run db:seed, pak výsledek nahraj do Supabase.
import { mkdirSync, writeFileSync } from 'node:fs'
import { QUESTIONS } from '../src/data/questions'
import { questionsForDay } from '../src/game/daily'
import { dictionary } from '../src/game/match'

const DAYS = 730
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`

const out: string[] = [
  '-- Vygenerováno skriptem scripts/gen-seed.ts – needitovat ručně.',
  'begin;',
  // Nic se nemaže: staré dny odkazují na své otázky. Rozpis už odehraných dnů se nepřepisuje.
]

for (const q of QUESTIONS) {
  out.push(`insert into public.questions (id, q) values (${lit(q.id)}, ${lit(q.q)}) on conflict (id) do update set q = excluded.q;`)
}

let answers = 0
for (const q of QUESTIONS) {
  const rows = dictionary(q).answers.map((a) => `(${lit(q.id)}, ${lit(a.canonical)}, ${a.tier})`)
  answers += rows.length
  out.push(`insert into public.answers (qid, canonical, tier) values\n  ${rows.join(',\n  ')}\non conflict (qid, canonical) do update set tier = excluded.tier;`)
}

const sched: string[] = []
for (let day = 1; day <= DAYS; day++) {
  questionsForDay(day).forEach((q, idx) => sched.push(`(${day}, ${idx}, ${lit(q.id)})`))
}
for (let i = 0; i < sched.length; i += 700) {
  out.push(`insert into public.schedule (day, idx, qid) values\n  ${sched.slice(i, i + 700).join(',\n  ')}\non conflict do nothing;`)
}
out.push('commit;', '')

mkdirSync('supabase', { recursive: true })
writeFileSync('supabase/seed.sql', out.join('\n'))
console.log(`supabase/seed.sql: ${QUESTIONS.length} otázek, ${answers} odpovědí, rozpis na ${DAYS} dní.`)
