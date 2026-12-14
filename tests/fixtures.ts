// Malá testovací sada otázek. Skutečné slovníky jsou v soukromém repozitáři a do testů nepatří.
import type { FullQuestion } from '../scripts/data-lib'

export const FIXTURE: FullQuestion[] = [
  {
    id: 'ovoce',
    q: 'Napiš ovoce',
    topic: 'data',
    t: { 10: 'Jablko|jablka, Hruška', 30: 'Švestka', 60: 'Meruňka', 85: 'Kumquat', 100: 'Durian' },
  },
  {
    id: 'barva',
    q: 'Napiš barvu',
    topic: 'web',
    t: { 10: 'Červená, Modrá', 15: 'Bílá', 30: 'Zelená', 60: 'Tyrkysová', 85: 'Magenta', 100: 'Vermilion' },
  },
  { id: 'port', q: 'Napiš port', topic: 'site', num: true, t: { 10: '80, 443', 30: '22', 60: '3306', 85: '5432', 100: '31337' } },
  { id: 'zkratka', q: 'Napiš zkratku', topic: 'nastroje', keys: true, t: { 10: 'Ctrl+C, Ctrl+V', 30: 'Ctrl+Z', 60: 'Alt+F4', 85: 'Win+L', 100: 'Ctrl+Alt+Del' } },
  { id: 'zvire', q: 'Napiš zvíře', topic: 'kultura', t: { 10: 'Pes, Kočka', 30: 'Tučňák', 60: 'Pásovec', 85: 'Vačice', 100: 'Axolotl' } },
  { id: 'mesto', q: 'Napiš město', topic: 'lide', t: { 10: 'Praha, Brno', 30: 'Ostrava', 60: 'Jihlava', 85: 'Kutná Hora', 100: 'Lázně Bělohrad' } },
  { id: 'jidlo', q: 'Napiš jídlo', topic: 'hardware', t: { 10: 'Pizza, Řízek', 30: 'Svíčková', 60: 'Kulajda', 85: 'Bryndzové halušky', 100: 'Topinka s tatarákem' } },
  { id: 'nastroj', q: 'Napiš nástroj', topic: 'bezpecnost', t: { 10: 'Kladivo', 30: 'Šroubovák', 60: 'Pilník', 85: 'Hoblík', 100: 'Kramlovačka' } },
  { id: 'reka', q: 'Napiš řeku', topic: 'systemy', t: { 10: 'Vltava, Labe', 30: 'Morava', 60: 'Sázava', 85: 'Lužnice', 100: 'Ploučnice' } },
  { id: 'jazyk', q: 'Napiš jazyk', topic: 'jazyky', t: { 10: 'Python, C++', 30: 'Rust', 60: 'Haskell', 85: 'Erlang', 100: 'Brainfuck' } },
]
