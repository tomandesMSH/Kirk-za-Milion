import { describe, expect, it } from 'vitest'
import { FIXTURE } from '../tests/fixtures'
import { applyAdditions, buildSchedule, buildSeed, entries, validate, type FullQuestion } from './data-lib'

const clone = (qs: FullQuestion[]) => qs.map((q) => ({ ...q, t: { ...q.t } }))

describe('validate', () => {
  it('testovací sada je v pořádku', () => {
    expect(validate(FIXTURE)).toEqual([])
  })

  it('najde duplicitní id, neznámé téma a chybějící úroveň', () => {
    const qs = clone(FIXTURE)
    qs.push({ ...qs[0] })
    qs[1].topic = 'nesmysl'
    delete qs[2].t[60]
    const p = validate(qs)
    expect(p.some((x) => x.includes('duplicitní id'))).toBe(true)
    expect(p.some((x) => x.includes('neznámé téma'))).toBe(true)
    expect(p.some((x) => x.includes('chybí úroveň 60'))).toBe(true)
  })

  it('najde kolizi aliasů po normalizaci', () => {
    const qs = clone(FIXTURE)
    qs[0].t[100] = 'Durian, Jablko'
    qs[1].t[85] = 'Magenta, Zelena'
    const p = validate(qs)
    expect(p.some((x) => x.includes('dvakrát'))).toBe(true)
    expect(p.some((x) => x.includes('koliduje'))).toBe(true)
  })
})

describe('applyAdditions', () => {
  const adds = [
    { qid: 'ovoce', canonical: 'Liči', tier: 85 },
    { qid: 'ovoce', canonical: 'jabko', tier: 10, alias_of: 'Jablko' },
    { qid: 'ovoce', canonical: 'Hruska', tier: 10 },
  ]

  it('přidá novou odpověď na konec úrovně a alias ke kanonickému tvaru', () => {
    const r = applyAdditions(FIXTURE, adds)
    expect(r.problems).toEqual([])
    expect(r.applied).toBe(2)
    const q = r.questions.find((x) => x.id === 'ovoce')!
    expect(q.t[85]).toBe('Kumquat, Liči')
    expect(q.t[10]).toBe('Jablko|jablka|jabko, Hruška')
    expect(validate(r.questions)).toEqual([])
    expect(FIXTURE[0].t[85]).toBe('Kumquat')
  })

  it('je idempotentní', () => {
    const once = applyAdditions(FIXTURE, adds).questions
    const twice = applyAdditions(once, adds)
    expect(twice.applied).toBe(0)
    expect(twice.questions).toEqual(once)
  })

  it('nahlásí neznámou otázku a neexistující odpověď pro alias', () => {
    const r = applyAdditions(FIXTURE, [
      { qid: 'neni', canonical: 'X', tier: 10 },
      { qid: 'ovoce', canonical: 'Y', tier: 10, alias_of: 'Neexistuje' },
    ])
    expect(r.problems).toHaveLength(2)
  })
})

describe('buildSchedule', () => {
  it('nemění odehrané dny a dnešek se zítřkem', () => {
    const first = buildSchedule(FIXTURE, [], 0, 10).schedule
    const changed = clone(FIXTURE).concat([{ id: 'nova', q: 'Nová', topic: 'web', t: {} }])
    const second = buildSchedule(changed, first, 3, 10)
    expect(second.frozen).toBe(4)
    expect(second.schedule.slice(0, 4)).toEqual(first.slice(0, 4))
    expect(second.schedule).toHaveLength(13)
  })

  it('nikdy nepoužité otázky jdou první, max 2 na téma', () => {
    const { schedule } = buildSchedule(FIXTURE, [], 0, 3)
    const topic = new Map(FIXTURE.map((q) => [q.id, q.topic]))
    for (const day of schedule) {
      const counts = new Map<string, number>()
      day.forEach((id) => counts.set(topic.get(id)!, (counts.get(topic.get(id)!) ?? 0) + 1))
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(2)
    }
    expect(new Set([...schedule[0], ...schedule[1]]).size).toBe(FIXTURE.length)
  })

  it('nahlásí otázku z odehraného dne, která zmizela', () => {
    const r = buildSchedule(FIXTURE, [['zmizela', 'ovoce']], 1, 1)
    expect(r.problems).toHaveLength(1)
  })
})

describe('buildSeed', () => {
  it('obsahuje všechny odpovědi a klíče', () => {
    const { sql, answers, keys } = buildSeed(FIXTURE, [FIXTURE.slice(0, 7).map((q) => q.id)])
    expect(answers).toBe(FIXTURE.reduce((n, q) => n + entries(q).length, 0))
    expect(keys).toBe(answers + 1)
    expect(sql).toContain("('ovoce', 'jablka', 'Jablko')")
    expect(sql).toContain('where public.schedule.day > public.current_day()')
  })
})
