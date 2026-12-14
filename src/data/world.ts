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
      'Hluboko pod abstrakcemi. Je tu ticho, slyšet jsou jen ventilátory.',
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
  {
    id: 'ui',
    name: 'UI',
    from: 0,
    color: '#34558e',
    ink: '#a9c4ff',
    words: ['[ OK ]', '[ Zrušit ]', '▣', '☐ zapamatovat', '×', '⤢', 'Načítám…', '⌕ hledat', '≡'],
  },
  {
    id: 'frontend',
    name: 'Frontend',
    from: 40,
    color: '#2b467a',
    ink: '#8fb2ff',
    words: ['<div>', '</div>', '<p>', '{ }', 'display: flex', 'onClick', 'useState()', '#fff', 'margin: 0 auto', '<span>', 'z-index: 9999'],
  },
  {
    id: 'api',
    name: 'API',
    from: 100,
    color: '#223c69',
    ink: '#7da3f0',
    words: ['GET /', 'POST /login', '200 OK', '{ "id": 1 }', 'Bearer …', '?q=', '404', 'fetch()', 'Content-Type', '429'],
  },
  {
    id: 'backend',
    name: 'Backend',
    from: 170,
    color: '#1c3156',
    ink: '#6f93dc',
    words: ['try { }', 'catch (e)', 'log.info', 'cron', 'queue', 'worker', 'await', 'retry(3)', 'TODO: fix', 'service'],
  },
  {
    id: 'db',
    name: 'Databáze',
    from: 250,
    color: '#172946',
    ink: '#5f83c8',
    words: ['SELECT *', 'JOIN', 'WHERE id = 1', 'COMMIT', 'ROLLBACK', 'NULL', 'PRIMARY KEY', 'B-tree', 'INDEX', 'DROP TABLE'],
  },
  {
    id: 'os',
    name: 'Operační systém',
    from: 330,
    color: '#132138',
    ink: '#5577b0',
    words: ['PID 1', 'fork()', '/etc', '/home', 'chmod 755', 'swap', '~$', 'sudo', 'nice -n 19', 'kill -9'],
  },
  {
    id: 'kernel',
    name: 'Kernel',
    from: 410,
    color: '#0f192b',
    ink: '#4d6a9c',
    words: ['syscall', 'ring 0', 'IRQ 14', 'scheduler', 'mmap', 'page fault', 'interrupt', 'int 0x80', 'panic()', 'spinlock'],
  },
  {
    id: 'firmware',
    name: 'Firmware',
    from: 490,
    color: '#0c131f',
    ink: '#4a6a7a',
    words: ['0xDEADBEEF', 'UEFI', 'POST', 'bootloader', '0x7C00', 'EEPROM', 'JMP', 'FF FF FF', 'reset vector', 'NOP'],
  },
  {
    id: 'hardware',
    name: 'Hardware',
    from: 570,
    color: '#08110e',
    ink: '#2f7a55',
    words: ['CPU', 'ALU', 'L1', 'L2', 'cache', 'DDR5', 'bus', 'clock', 'PCIe', 'registr'],
  },
  {
    id: 'silicon',
    name: 'Křemík',
    from: 650,
    color: '#040806',
    ink: '#2fae6a',
    words: ['1', '0', 'NAND', 'NOR', 'p-n', 'Si', 'hradlo', 'e⁻', '1', '0', '1'],
  },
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
  { at: 12, text: 'myš poprvé předvedl Douglas Engelbart v roce 1968' },
  { at: 28, text: 'okna a ikony ukázal už Xerox Alto v roce 1973' },
  { at: 52, text: 'první web běží od roku 1991 na info.cern.ch' },
  { at: 78, text: 'JavaScript vznikl v roce 1995 zhruba za 10 dní' },
  { at: 112, text: 'stavový kód 418 „I’m a teapot“ byl aprílový vtip (RFC 2324)' },
  { at: 140, text: 'REST popsal Roy Fielding v disertaci v roce 2000' },
  { at: 185, text: 'Node.js představil Ryan Dahl v roce 2009' },
  { at: 220, text: 'nejstarší web server: CERN httpd, 1990' },
  { at: 265, text: 'relační model popsal Edgar F. Codd v roce 1970' },
  { at: 300, text: 'SQLite je nejspíš nejrozšířenější databáze světa' },
  { at: 345, text: 'Unix vznikl v Bellových laboratořích kolem roku 1969' },
  { at: 380, text: 'Linux oznámil Linus Torvalds v srpnu 1991 jako „jen hobby“' },
  { at: 425, text: 'linuxové jádro má přes 30 milionů řádků kódu' },
  { at: 462, text: 'kernel panic je unixová modrá obrazovka smrti' },
  { at: 505, text: 'v roce 1947 našli v počítači Mark II skutečnou můru – „bug“' },
  { at: 540, text: 'boot sektor PC se nahrává na adresu 0x7C00' },
  { at: 588, text: 'Intel 4004 z roku 1971 měl asi 2 300 tranzistorů' },
  { at: 620, text: 'ENIAC (1945) vážil kolem 27 tun' },
  { at: 662, text: 'tranzistor vynalezli v Bellových laboratořích v roce 1947' },
  { at: 684, text: 'dnešní čipy mají desítky miliard tranzistorů' },
  { at: 698, text: 'dno stacku — pod tebou už je jen písek' },
]

export const MISS_FLAVOR_REJECT = [
  'Tohle ve slovníku nemáme. Zkus jiné.',
  'Kompilátor tohle nezná.',
  'Syntax error. Zkus jinou odpověď.',
  'Tohle neprošlo testy.',
]
