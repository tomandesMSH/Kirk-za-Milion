import type { QuestionDef } from '../data/questions'
import type { Tier } from '../data/world'

/** Uznaná odpověď, jak ji vrací server (slovníky v kódu hry nejsou). */
export interface Answer {
  canonical: string
  tier: Exclude<Tier, 0>
  /** Pořadí v rámci úrovně (0 = nejčastější). */
  rank: number
  /** Odhad podílu hráčů, kteří ji napíšou (0–1), dokud není dost skutečných her. */
  est: number
}

/**
 * Převede napsanou odpověď na klíč, který se porovnává se slovníkem na serveru.
 * Stejnou funkci používá scripts/data-sync.ts pro klíče ve slovníku – musí zůstat shodná.
 */
export function normalize(raw: string, q?: Pick<QuestionDef, 'num' | 'keys'>): string {
  let s = raw.trim().toLowerCase()
  if (q?.num) {
    const m = s.match(/\d+/)
    return m ? String(Number(m[0])) : ''
  }
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  s = s.replace(/[’'`"„“”]/g, '')
  if (q?.keys) {
    s = s
      .replace(/control/g, 'ctrl')
      .replace(/command|⌘/g, 'cmd')
      .replace(/windows|super/g, 'win')
      .replace(/escape/g, 'esc')
      .replace(/delete/g, 'del')
      .replace(/[+\-\s]/g, '')
    return s
  }
  // Odstraníme oddělovače, ale necháme +, # a * (C++, C#, void*).
  s = s.replace(/[\s\-_./!:,()]/g, '')
  return s
}
