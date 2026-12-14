// Otázky a slovníky odpovědí.
// Formát: každá úroveň je řetězec odpovědí oddělených ", ".
// Aliasy jedné odpovědi se oddělují "|" (první je kanonický tvar).
// V rámci úrovně jsou odpovědi seřazené od nejčastější.
// 15 = chytrácká / napůl sedící odpověď.

export type TopicId =
  | 'jazyky'
  | 'web'
  | 'systemy'
  | 'site'
  | 'hardware'
  | 'lide'
  | 'kultura'
  | 'data'
  | 'bezpecnost'
  | 'nastroje'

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
  t: { 10: string; 15?: string; 30: string; 60: string; 85: string; 100: string }
}

export const QUESTIONS: QuestionDef[] = [
]
