import { dayNumber, randomQuestions } from './game/daily'

export function go(path: string) {
  window.location.hash = '#/' + path
}

/** Vylosuje novou sadu pro nekonečný režim a vrátí cestu na ni. */
export function unlimitedPath(today = dayNumber()): string {
  const ids = randomQuestions(Date.now(), today).map((q) => q.id)
  return 'nekonecno/' + ids.join('~')
}
