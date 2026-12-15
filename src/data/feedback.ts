/** Odkud se hráč o hře dozvěděl (id musí sedět s kontrolou v tabulce public.sources). */
export const SOURCES = [
  { id: 'kamarad', label: 'od kamaráda' },
  { id: 'prace', label: 'z práce / od kolegy' },
  { id: 'socialni', label: 'sociální sítě' },
  { id: 'reddit', label: 'Reddit' },
  { id: 'komunita', label: 'Discord / Slack' },
  { id: 'hledani', label: 'vyhledávání' },
  { id: 'clanek', label: 'článek / newsletter' },
  { id: 'jinak', label: 'jinak' },
] as const

export type SourceId = (typeof SOURCES)[number]['id']

export const sourceLabel = (id: string) => SOURCES.find((s) => s.id === id)?.label ?? id
