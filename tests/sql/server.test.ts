// Serverové funkce (migrace v supabase/migrations) nad PGlite s testovací sadou otázek.
import { PGlite } from '@electric-sql/pglite'
import { fuzzystrmatch } from '@electric-sql/pglite/contrib/fuzzystrmatch'
import { readFileSync, readdirSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildSeed } from '../../scripts/data-lib'
import { FIXTURE } from '../fixtures'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
const ADMIN = '00000000-0000-0000-0000-0000000000ad'

let db: PGlite
let today: number
let sched: string[][]

/** Dotaz jako přihlášený hráč (role authenticated). Vrací řádky, nebo chybu jako Error. */
async function as<T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false)`)
  try {
    return (await db.query<T>(sql, params)).rows
  } finally {
    await db.exec('reset role')
  }
}
const rpc = async (uid: string, fn: string, args: unknown[]) => {
  const ph = args.map((_, i) => `$${i + 1}`).join(', ')
  return (await as<{ r: any }>(uid, `select public.${fn}(${ph}) as r`, args))[0].r
}
const check = (uid: string, mode: string, day: number, idx: number, qid: string, key: string) =>
  rpc(uid, 'check_answer', [mode, day, idx, qid, key])

beforeAll(async () => {
  db = new PGlite({ extensions: { fuzzystrmatch } })
  // To, co v Supabase existuje samo: role, schéma auth a extensions.
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema extensions;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    grant usage on schema extensions to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))
  today = (await db.query<{ d: number }>('select public.current_day() as d')).rows[0].d
  // Uplynulé dny mají vždy prvních 7 otázek, od dneška jdou první 3 dosud nepoužité (ty ještě nejsou veřejné).
  const ids = FIXTURE.map((q) => q.id)
  sched = Array.from({ length: today + 3 }, (_, i) => (i + 1 < today ? ids.slice(0, 7) : [...ids.slice(7), ...ids.slice(0, 4)]))
  await db.exec(buildSeed(FIXTURE, sched).sql)
  await db.exec(`insert into auth.users values ('${A}'), ('${B}'), ('${ADMIN}'); insert into public.admins values ('${ADMIN}');`)
}, 60_000)

const qidOf = (day: number, idx: number) => sched[day - 1][idx]

describe('denní hra', () => {
  it('uzná přesnou odpověď a pak drží první uznanou', async () => {
    const qid = qidOf(today, 0)
    const key = (await db.query<{ key: string }>('select key from public.answer_keys k join public.answers a using (qid, canonical) where qid = $1 order by a.tier desc limit 1', [qid])).rows[0].key
    const r = await check(A, 'daily', today, 0, qid, key)
    expect(r.ok).toBe(true)
    expect(r.fuzzy).toBe(false)
    const again = await check(A, 'daily', today, 0, qid, 'cokoliv')
    expect(again.canonical).toBe(r.canonical)
  })

  it('toleruje překlep jen u textových otázek', async () => {
    expect(await rpc(ADMIN, 'match_answer', ['barva', 'tyrkysova']).catch(() => 'denied')).toBe('denied')
    const fz = (await db.query<{ r: any }>("select public.match_answer('barva', 'tyrkisova') as r")).rows[0].r
    expect(fz).toMatchObject({ canonical: 'Tyrkysová', fuzzy: true })
    const num = (await db.query<{ r: any }>("select public.match_answer('port', '4430') as r")).rows[0].r
    expect(num).toBeNull()
  })

  it('netrefu odmítne a zapíše si ji (bez duplicit, max 10)', async () => {
    const qid = qidOf(today, 1)
    expect(await check(A, 'daily', today, 1, qid, 'zcelaneznamaodpoved')).toEqual({ ok: false, reason: 'miss' })
    await check(A, 'daily', today, 1, qid, 'zcelaneznamaodpoved')
    for (let i = 0; i < 12; i++) await check(A, 'daily', today, 1, qid, 'nesmysl' + i)
    const m = (await db.query<{ misses: string[] }>('select misses from public.daily_rounds where user_id = $1 and day = $2 and idx = 1', [A, today])).rows[0].misses
    expect(m[0]).toBe('zcelaneznamaodpoved')
    expect(m).toHaveLength(10)
  })

  it('odmítne cizí otázku a odpověď po časovém limitu', async () => {
    await expect(check(A, 'daily', today, 2, qidOf(today, 3), 'x')).rejects.toThrow(/nesedí/)
    await rpc(A, 'start_round', [today, 3])
    await db.query("update public.daily_rounds set started_at = now() - interval '1 minute' where user_id = $1 and idx = 3", [A])
    expect(await check(A, 'daily', today, 3, qidOf(today, 3), 'x')).toEqual({ ok: false, reason: 'time' })
  })

  it('prázdný klíč jen zjistí stav kola a nic nezapíše', async () => {
    const probe = (idx: number) => check(B, 'daily', today, idx, qidOf(today, idx), '')
    expect(await probe(0)).toEqual({ ok: false, reason: 'miss' })
    const row = (await db.query<{ misses: string[]; canonical: string | null }>('select misses, canonical from public.daily_rounds where user_id = $1 and day = $2 and idx = 0', [B, today])).rows[0]
    expect(row).toEqual({ misses: [], canonical: null })
    await db.query("update public.daily_rounds set started_at = now() - interval '1 hour' where user_id = $1 and idx = 0", [B])
    expect(await probe(0)).toEqual({ ok: false, reason: 'time' })
    // Zodpovězené kolo vrátí původní odpověď i po limitu.
    expect((await check(A, 'daily', today, 0, qidOf(today, 0), '')).ok).toBe(true)
  })

  it('slovník dneška ukáže až po odeslání a skóre spočítá server', async () => {
    const qid = qidOf(today, 0)
    expect(await rpc(A, 'question_answers', [[qid]])).toEqual({})
    const sub = await rpc(A, 'submit_daily', [today])
    const first = (await db.query<{ tier: number }>('select tier from public.daily_rounds where user_id = $1 and day = $2 and idx = 0', [A, today])).rows[0]
    expect(sub.score).toBe(first.tier)
    expect(await check(A, 'daily', today, 4, qidOf(today, 4), 'x')).toEqual({ ok: false, reason: 'done' })
    expect((await rpc(A, 'question_answers', [[qid]]))[qid].length).toBeGreaterThan(0)
    expect(await rpc(B, 'question_answers', [[qid]])).toEqual({})
  })
})

describe('archiv a nekonečný režim', () => {
  it('archiv jen pro uplynulé dny', async () => {
    expect((await check(B, 'archive', 1, 0, qidOf(1, 0), 'x')).ok).toBe(false)
    await expect(check(B, 'archive', today, 0, qidOf(today, 0), 'x')).rejects.toThrow(/archiv/)
  })

  it('nekonečný režim jen s otázkami, které už byly', async () => {
    const past = new Set(sched.slice(0, today - 1).flat())
    const fut = FIXTURE.map((q) => q.id).find((id) => !past.has(id))
    if (fut) await expect(check(B, 'unlimited', 0, 0, fut, 'x')).rejects.toThrow(/nebyla/)
    if (past.size) expect((await check(B, 'unlimited', 0, 0, [...past][0], 'x')).ok).toBe(false)
  })
})

describe('přístupová práva', () => {
  it('hráč nečte tabulky se slovníkem ani průběh her', async () => {
    for (const t of ['answer_keys', 'answers', 'daily_rounds', 'answer_additions']) {
      await expect(as(B, `select count(*) from public.${t}`)).rejects.toThrow()
    }
  })

  it('stará verze submit_daily s odpověďmi už neexistuje', async () => {
    await expect(as(B, "select public.submit_daily(1, '[]'::jsonb)")).rejects.toThrow()
  })

  it('admin funkce jsou jen pro adminy', async () => {
    for (const fn of ['admin_additions()', 'admin_question_stats()', 'admin_reports()']) {
      await expect(as(B, `select public.${fn}`)).rejects.toThrow(/adminy/)
    }
    await expect(as(B, "select public.admin_add_answer('ovoce', 'Liči', 'lici', 85, null)")).rejects.toThrow(/adminy/)
  })
})

describe('admin', () => {
  it('přidá novou odpověď, alias a označí hlášení', async () => {
    const rep = await as<{ id: number }>(B, "insert into public.reports (qid, input) values ('ovoce', 'liči') returning id")
    const r = await rpc(ADMIN, 'admin_add_answer', ['ovoce', 'Liči', 'lici', 85, null, [rep[0].id]])
    expect(r).toMatchObject({ canonical: 'Liči', tier: 85, alias: false })
    await rpc(ADMIN, 'admin_add_answer', ['ovoce', 'jabko', 'jabko', 10, 'Jablko', []])
    const m = (await db.query<{ r: any }>("select public.match_answer('ovoce', 'jabko') as a, public.match_answer('ovoce', 'lici') as r")).rows[0]
    expect(m.r).toMatchObject({ canonical: 'Liči', tier: 85 })
    expect((await db.query<{ status: string }>('select status from public.reports where id = $1', [rep[0].id])).rows[0].status).toBe('added')
    const adds = await rpc(ADMIN, 'admin_additions', [])
    expect(adds.map((a: any) => [a.canonical, a.alias_of])).toEqual([
      ['Liči', null],
      ['jabko', 'Jablko'],
    ])
  })

  it('odmítne klíč, který už slovník zná, a neplatné vstupy', async () => {
    await expect(rpc(ADMIN, 'admin_add_answer', ['ovoce', 'Jablíčko', 'jablko', 10, null, []])).rejects.toThrow(/uznává/)
    await expect(rpc(ADMIN, 'admin_add_answer', ['ovoce', 'A, B', 'ab', 10, null, []])).rejects.toThrow(/čárku/)
    await expect(rpc(ADMIN, 'admin_add_answer', ['ovoce', 'Mango', 'mango', 42, null, []])).rejects.toThrow(/úroveň/)
    await expect(rpc(ADMIN, 'admin_add_answer', ['ovoce', 'x', 'xx', 10, 'Neni', []])).rejects.toThrow(/není/)
  })

  it('přehled kvality ukáže odehrané otázky a netrefené vstupy', async () => {
    const stats = await rpc(ADMIN, 'admin_question_stats', [])
    const q1 = stats.find((s: any) => s.qid === qidOf(today, 1))
    expect(q1).toMatchObject({ plays: 1, missed: 1 })
    expect(q1.misses).toContainEqual({ k: 'zcelaneznamaodpoved', n: 1 })
    expect(q1.misses).toHaveLength(10)
    const q0 = stats.find((s: any) => s.qid === qidOf(today, 0))
    expect(q0.top).toHaveLength(1)
  })
})

describe('koncepty otázek', () => {
  it('zakládá a čte jen admin', async () => {
    const ins = "insert into public.question_drafts (text, topic) values ('Napiš testovací otázku', 'web')"
    await expect(as(B, ins)).rejects.toThrow()
    await as(ADMIN, ins)
    expect(await as(B, 'select * from public.question_drafts')).toEqual([])
    const rows = await as<{ text: string; status: string }>(ADMIN, 'select text, status from public.question_drafts')
    expect(rows).toEqual([{ text: 'Napiš testovací otázku', status: 'new' }])
    await expect(as(ADMIN, "insert into public.question_drafts (text, topic) values ('Špatné téma', 'nic')")).rejects.toThrow()
  })
})

describe('zpětná vazba', () => {
  it('hvězdičky i komentář jsou nepovinné, ale prázdný řádek ne', async () => {
    await as(A, 'insert into public.ratings (day, rating) values (1, 4)')
    await as(A, "insert into public.ratings (day, comment) values (2, 'super otázky')")
    await as(B, "insert into public.ratings (day, rating, comment) values (1, 2, 'těžké')")
    await expect(as(A, 'insert into public.ratings (day) values (3)')).rejects.toThrow()
    await expect(as(A, `insert into public.ratings (day, comment) values (3, '${'x'.repeat(501)}')`)).rejects.toThrow()
    const days = await rpc(ADMIN, 'admin_ratings', [])
    expect(days.find((d: any) => d.day === 1)).toMatchObject({ count: 2, comments: 1 })
    expect(days.find((d: any) => d.day === 2)).toMatchObject({ avg: null, count: 0, comments: 1 })
    const fb = await rpc(ADMIN, 'admin_feedback', [])
    expect(fb.comments.map((c: any) => c.comment).sort()).toEqual(['super otázky', 'těžké'])
  })

  it('zdroj: jeden na hráče, jen známé hodnoty, čte ho jen hráč a admin', async () => {
    await as(A, "insert into public.sources (source, detail) values ('reddit', 'r/czech')")
    await as(B, "insert into public.sources (source) values ('reddit')")
    await expect(as(A, "insert into public.sources (source) values ('kamarad')")).rejects.toThrow()
    await expect(as(B, "update public.sources set source = 'neznamo'")).rejects.toThrow()
    await as(B, "update public.sources set source = 'kamarad'")
    expect(await as(B, 'select source from public.sources')).toEqual([{ source: 'kamarad' }])
    await expect(rpc(A, 'admin_feedback', [])).rejects.toThrow(/admin/)
    const fb = await rpc(ADMIN, 'admin_feedback', [])
    expect(fb.sources).toEqual(
      expect.arrayContaining([
        { source: 'reddit', count: 1, details: ['r/czech'] },
        { source: 'kamarad', count: 1, details: [] },
      ]),
    )
  })
})

describe('smazání účtu', () => {
  it('smaže hráče i všechna jeho data, admina ne', async () => {
    const C = '00000000-0000-0000-0000-00000000000c'
    await db.exec(`insert into auth.users values ('${C}')`)
    await as(C, "insert into public.profiles (id, nickname) values (auth.uid(), 'smazat')")
    await as(C, "insert into public.reports (qid, input) values ('ovoce', 'x')")
    await check(C, 'daily', today, 0, qidOf(today, 0), 'x')
    await rpc(C, 'submit_daily', [today])
    await rpc(C, 'delete_my_account', [])
    const left = (
      await db.query<{ n: number }>(
        `select (select count(*) from auth.users where id = $1) + (select count(*) from public.profiles where id = $1)
              + (select count(*) from public.games where user_id = $1) + (select count(*) from public.reports where user_id = $1)
              + (select count(*) from public.daily_rounds where user_id = $1) as n`,
        [C],
      )
    ).rows[0].n
    expect(Number(left)).toBe(0)
    await expect(rpc(ADMIN, 'delete_my_account', [])).rejects.toThrow(/admin/)
  })
})
