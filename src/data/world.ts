// Herní svět: úrovně bodů, vrstvy stacku, zajímavosti a hlášky.

export type Tier = 0 | 10 | 15 | 30 | 60 | 85 | 100
export const SCORING_TIERS: Exclude<Tier, 0>[] = [10, 15, 30, 60, 85, 100]

export interface TierInfo {
  name: string
  long: string
  color: string
  desc: string
  flavor: string[]
}

export const TIERS: Record<Tier, TierInfo> = {
  0: {
    name: 'Timeout',
    long: '408 Request Timeout',
    color: '#5b6478',
    desc: 'Čas vypršel nebo žádná uznaná odpověď.',
    flavor: [
      'Hodiny byly rychlejší než tvůj build.',
      'Request timeout. Zkus to v dalším kole.',
      'Prázdný commit. I to se stává.',
      'Ani jeden řádek. Aspoň nic nerozbiješ.',
    ],
  },
  10: {
    name: 'Intern',
    long: 'Intern',
    color: '#8fa3bf',
    desc: 'Odpověď, kterou napíše skoro každý.',
    flavor: [
      'Správně! Jen to napsala půlka open spacu.',
      'Hello world odpověď. Funguje, ale nikoho nepřekvapí.',
      'Tohle je první výsledek na Googlu.',
      'Jistota. Code review by to schválilo bez komentáře.',
      'Default nastavení. Příště zkus o vrstvu hlouběji.',
      'Bod je bod. Ale dole jsou zajímavější věci.',
    ],
  },
  15: {
    name: 'Copy-paste',
    long: 'Copy-paste ze Stack Overflow',
    color: '#d4a72c',
    desc: 'Chytrácká finta nebo odpověď, která sedí jen napůl. Uznáno, ale za pár bodů.',
    flavor: [
      'Technicky… no, skoro. Uznáváme s přimhouřeným okem.',
      'Funguje to, ale nikdo neví proč. Jako copy-paste ze Stack Overflow.',
      'Chytré. Jen ne úplně to, na co se ptáme.',
      'Workaround místo opravy. I to se počítá, jen míň.',
    ],
  },
  30: {
    name: 'Junior',
    long: 'Junior',
    color: '#4fc3f7',
    desc: 'Dobrá odpověď, kterou zná hodně lidí, ale nenapadne hned každého.',
    flavor: [
      'Solidní. Tohle by prošlo i pull requestem.',
      'Junior, ale nadějný. Pokračuj.',
      'Pěkně. Už se nedržíš jen na povrchu.',
      'Dobrá volba. Tahle odpověď má i dokumentaci.',
      'Tady už UI končí a začíná zábava.',
    ],
  },
  60: {
    name: 'Senior',
    long: 'Senior',
    color: '#6dff8f',
    desc: 'Vzácná odpověď, na kterou přijde jen málokdo.',
    flavor: [
      'Senior move. Tohle juniori neznají.',
      'Tuhle odpověď našel jen ten, kdo četl manuál.',
      'Pěkný ponor. Ostatní ještě ladí CSS.',
      'Tohle by si zasloužilo kudos na standupu.',
      'Vidíš to? To je produkce. A ty ji nerozbil/a.',
    ],
  },
  85: {
    name: 'Architekt',
    long: 'Softwarový architekt',
    color: '#c58cff',
    desc: 'Velmi vzácná odpověď. Tohle skoro nikdo nenapíše.',
    flavor: [
      'Architekt! Kreslíš diagramy, kterým nikdo jiný nerozumí.',
      'Tohle znají jen lidé, kteří pamatují verzi 0.1.',
      'Hluboko pod abstrakcemi. Tady je ticho a jen ventilátory.',
      'Tohle by vyhrálo hackathon.',
    ],
  },
  100: {
    name: '10x engineer',
    long: '10x engineer',
    color: '#ffb000',
    desc: 'Perla. Geniální odpověď, kterou kromě tebe napsala jen hrstka lidí.',
    flavor: [
      'Perla! Tohle jde rovnou do changelogu.',
      'Jeden z milionu. Kirk by byl hrdý.',
      'Legendární. Screenshotni to, než přijde code review.',
      'Tohle nenapsal ani senior s třiceti lety praxe.',
    ],
  },
}

// Jedno bodové „zrnko“ hloubky v pixelech scény.
export const PX_PER_POINT = 14
export const MAX_SCORE = 700

export interface Layer {
  id: string
  name: string
  from: number // bodová hloubka, od které vrstva začíná
  color: string // barva pozadí vrstvy
  ink: string // barva dekorace
  words: string[]
}

export const LAYERS: Layer[] = [
]

export function layerAt(points: number): Layer {
  let current = LAYERS[0]
  for (const l of LAYERS) if (points >= l.from) current = l
  return current
}

export interface DepthFact {
  at: number // bodová hloubka
  text: string
}

// Zajímavosti, které se objevují po stranách při sestupu.
export const FACTS: DepthFact[] = [
]

export const MISS_FLAVOR_REJECT = [
  'Tohle ve slovníku nemáme. Zkus jiné.',
  'Kompilátor tohle nezná.',
  'Syntax error. Zkus jinou odpověď.',
  'Tohle neprošlo testy.',
]
