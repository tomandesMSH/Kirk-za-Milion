import { describe, expect, it } from 'vitest'
import SCHEDULE from '../data/schedule.json'
import { QUESTIONS } from '../data/questions'
import { ROUNDS, dayNumber, publishedQuestions, questionsForDay, randomQuestions } from './daily'

const sched = SCHEDULE as string[][]

describe('rozpis dnů', () => {
  it('první čtyři dny (už odehrané) se nemění', () => {
    expect(sched.slice(0, 4)).toEqual([
      ['opensource', 'js-framework', 'utok', 'databaze', 'port', 'css-barva', 'notebook'],
      ['klavesa', 'prohlizec', 'linux-prikaz', 'jazyk', 'cesky-it', 'procesory', 'http-kod'],
      ['konektor', 'uvnitr-pc', 'datovy-typ', 'tld', 'osobnost', 'tla', 'jednotka-dat'],
      ['hra-90s', 'pripona', 'zkratky', 'klicove-slovo', 'socialni-sit', 'git', 'ai'],
    ])
  })

  it('každý den má 7 různých existujících otázek', () => {
    const ids = new Set(QUESTIONS.map((q) => q.id))
    for (const day of sched) {
      expect(day).toHaveLength(ROUNDS)
      expect(new Set(day).size).toBe(ROUNDS)
      for (const id of day) expect(ids.has(id)).toBe(true)
    }
  })

  it('rozpis vydrží aspoň měsíc dopředu', () => {
    expect(sched.length).toBeGreaterThan(dayNumber() + 30)
  })

  it('questionsForDay vrací otázky z rozpisu', () => {
    expect(questionsForDay(2).map((q) => q.id)).toEqual(sched[1])
    expect(questionsForDay(0)).toEqual([])
  })

  it('nekonečný režim bere jen otázky z uplynulých dní', () => {
    const today = 4
    const past = new Set(sched.slice(0, today - 1).flat())
    expect(publishedQuestions(today).every((q) => past.has(q.id))).toBe(true)
    expect(publishedQuestions(1)).toEqual([])
    const r = randomQuestions(42, today)
    expect(r).toHaveLength(ROUNDS)
    expect(r.every((q) => past.has(q.id))).toBe(true)
  })
})
