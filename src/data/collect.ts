// Avatary (sondy) za sérii a tvorové (bugy) za úspěchy.

export interface Sprite {
  rows: string[]
  palette: Record<string, string>
}

const OUT = '#0b1020'

export interface Avatar {
  id: string
  name: string
  streak: number // potřebná nejlepší série
  line: string
  sprite: Sprite
}

export const AVATARS: Avatar[] = [
  {
    id: 'kurzor',
    name: 'Kurzor',
    streak: 0,
    line: 'Klik sem, klik tam. Začíná se vždycky na povrchu.',
    sprite: {
      palette: { X: OUT, W: '#ffffff' },
      rows: [
        'X..........',
        'XX.........',
        'XWX........',
        'XWWX.......',
        'XWWWX......',
        'XWWWWX.....',
        'XWWWWWX....',
        'XWWWWWWX...',
        'XWWWWWWWX..',
        'XWWWWWXXXX.',
        'XWWXWWX....',
        'XWX.XWWX...',
        'XX..XWWX...',
        'X....XWWX..',
        '.....XWWX..',
        '......XX...',
      ],
    },
  },
  {
    id: 'bit',
    name: 'Bit',
    streak: 3,
    line: 'Jednička, která se rozhodla jít hlouběji.',
    sprite: {
      palette: { G: '#39ff88', D: '#0f3d26' },
      rows: [
        '.GGGGGGGG.',
        'GDDDDDDDDG',
        'GDDDGGDDDG',
        'GDDGGGDDDG',
        'GDDDGGDDDG',
        'GDDDGGDDDG',
        'GDDDGGDDDG',
        'GDDGGGGDDG',
        'GDDDDDDDDG',
        '.GGGGGGGG.',
      ],
    },
  },
  {
    id: 'kachna',
    name: 'Debug kachna',
    streak: 5,
    line: 'Vysvětli jí svůj kód a chyba se najde sama.',
    sprite: {
      palette: { Y: '#ffd23f', O: '#ff8a1f', K: OUT },
      rows: [
        '....YYYY....',
        '...YYYYYY...',
        '...YYKYYYOO.',
        '...YYYYYYOOO',
        '....YYYY....',
        '.YYYYYYYYYY.',
        'YYYYYYYYYYYY',
        'YYYYYYYYYYY.',
        '.YYYYYYYYY..',
        '..YYYYYYY...',
      ],
    },
  },
  {
    id: 'demon',
    name: 'Démon',
    streak: 14,
    line: 'Běží na pozadí. Nikdo neví, co přesně dělá.',
    sprite: {
      palette: { R: '#ff4d5e', W: '#ffffff', K: OUT },
      rows: [
        '.R......R.',
        '.RR....RR.',
        '..RRRRRR..',
        '.RRRRRRRR.',
        '.RWKRRWKR.',
        '.RRRRRRRR.',
        '.RRKKKKRR.',
        '..RRRRRR..',
        '.R.R..R.R.',
      ],
    },
  },
  {
    id: 'root',
    name: 'Root',
    streak: 30,
    line: 'S velkou mocí přichází velké sudo.',
    sprite: {
      palette: { A: '#8fa3bf', G: '#39ff88', K: '#0b1020' },
      rows: [
        'AAAAAAAAAA',
        'AKKKKKKKKA',
        'AKGKGKKKKA',
        'AKGGGGKKKA',
        'AKGKGKKKKA',
        'AKGGGGKKKA',
        'AKGKGKKGGA',
        'AKKKKKKKKA',
        'AAAAAAAAAA',
        '....AA....',
        '..AAAAAA..',
      ],
    },
  },
  {
    id: 'kafe',
    name: 'Hrnek kafe',
    streak: 45,
    line: 'Hlavní závislost každého produkčního systému.',
    sprite: {
      palette: { S: '#8fa3bf', W: '#f2f2f2', B: '#6b3f1f' },
      rows: [
        '.S.S.S....',
        '..S.S.....',
        'WWWWWWW...',
        'WBBBBBWWW.',
        'WBBBBBW.W.',
        'WBBBBBW.W.',
        'WBBBBBWWW.',
        'WBBBBBW...',
        '.WWWWW....',
      ],
    },
  },
  {
    id: 'mainframe',
    name: 'Mainframe',
    streak: 75,
    line: 'Pamatuje děrné štítky a pořád běží.',
    sprite: {
      palette: { A: '#a7b3c6', K: '#1b2333', W: '#e9eef7', G: '#39ff88', R: '#ff4d5e', D: '#5c677d' },
      rows: [
        'AAAAAAAAAA',
        'AKKKAAKKKA',
        'AKWKAAKWKA',
        'AKKKAAKKKA',
        'AAAAAAAAAA',
        'AGDRDGDRDA',
        'AAAAAAAAAA',
        'ADADADADAA',
        'AAAAAAAAAA',
      ],
    },
  },
  {
    id: 'qubit',
    name: 'Qubit',
    streak: 150,
    line: 'Je zároveň na povrchu i na dně. Dokud se nepodíváš.',
    sprite: {
      palette: { P: '#c58cff', Y: '#ffb000' },
      rows: [
        '...PPPP...',
        '..P....P..',
        '.P...Y..P.',
        'P...YY...P',
        'P..Y.Y...P',
        'P....Y...P',
        '.P...Y..P.',
        '..P....P..',
        '...PPPP...',
      ],
    },
  },
]

function bug(color: string, eye = '#ffffff'): Sprite {
  return {
    palette: { K: OUT, C: color, W: eye },
    rows: [
      '..K....K..',
      '...K..K...',
      '..CCCCCC..',
      '.CCWCCWCC.',
      'KCCCCCCCCK',
      '.CCCCCCCC.',
      'KCCCCCCCCK',
      '.CCCCCCCC.',
      'K.CCCCCC.K',
    ],
  }
}

export interface CreatureCtx {
  rounds: { tier: number; timeMs: number; tries: number }[]
  mode: 'daily' | 'archive' | 'unlimited'
  streak: number
}

export interface Creature {
  id: string
  name: string
  line: string
  how: string
  sprite: Sprite
  check: (c: CreatureCtx) => boolean
}

const sum = (r: CreatureCtx['rounds']) => r.reduce((s, x) => s + x.tier, 0)

export const CREATURES: Creature[] = [
  {
    id: 'kachna',
    name: 'Gumová kachnička',
    line: 'Poslouchá bez přerušování. Nejlepší kolegyně v týmu.',
    how: 'Dohraj první hru.',
    sprite: AVATARS[2].sprite,
    check: () => true,
  },
  {
    id: 'nullpointer',
    name: 'NullPointer',
    line: 'Ukazuje do prázdna. Přesně jako tvoje odpověď.',
    how: 'Nech v kole vypršet čas.',
    sprite: bug('#5b6478'),
    check: (c) => c.rounds.some((r) => r.tier === 0),
  },
  {
    id: 'memory-leak',
    name: 'Memory leak',
    line: 'Pomalu žere všechno kolem sebe.',
    how: 'Zkus v jednom kole aspoň 4 odpovědi.',
    sprite: bug('#4fc3f7'),
    check: (c) => c.rounds.some((r) => r.tries >= 4),
  },
  {
    id: 'race-condition',
    name: 'Race condition',
    line: 'Někdy tu je, někdy ne. Záleží, kdo přijde první.',
    how: 'Odpověz za 60+ bodů v posledních 3 sekundách.',
    sprite: bug('#ff8a1f'),
    check: (c) => c.rounds.some((r) => r.tier >= 60 && r.timeMs >= 22_000),
  },
  {
    id: 'spaghetti',
    name: 'Špagetový kód',
    line: 'Všechno souvisí se vším. Nikdo neví proč.',
    how: 'Získej v jedné hře 3× Copy-paste.',
    sprite: bug('#d4a72c'),
    check: (c) => c.rounds.filter((r) => r.tier === 15).length >= 3,
  },
  {
    id: 'heisenbug',
    name: 'Heisenbug',
    line: 'Jakmile se na něj podíváš, zmizí.',
    how: 'Získej 85+ bodů, když už jsi v Kernelu nebo hlouběji.',
    sprite: bug('#c58cff'),
    check: (c) => {
      let acc = 0
      for (const r of c.rounds) {
        if (acc >= 410 && r.tier >= 85) return true
        acc += r.tier
      }
      return false
    },
  },
  {
    id: 'zero-day',
    name: 'Zero-day',
    line: 'Nikdo o něm neví. Kromě tebe.',
    how: 'Najdi perlu (odpověď za 100 bodů).',
    sprite: bug('#ffb000', '#0b1020'),
    check: (c) => c.rounds.some((r) => r.tier === 100),
  },
  {
    id: 'fork-bomba',
    name: 'Fork bomba',
    line: ':(){ :|:& };: — množí se, dokud nespadne celý stroj.',
    how: 'Ve všech 7 kolech aspoň 30 bodů.',
    sprite: bug('#ff4d5e'),
    check: (c) => c.rounds.length === 7 && c.rounds.every((r) => r.tier >= 30),
  },
  {
    id: 'segfault',
    name: 'Segfault',
    line: 'Sáhl tam, kam neměl. A teď je tu s tebou na dně.',
    how: 'Dostaň se až do vrstvy Křemík (650+ bodů).',
    sprite: bug('#39ff88', '#0b1020'),
    check: (c) => sum(c.rounds) >= 650,
  },
  {
    id: 'zombie',
    name: 'Zombie proces',
    line: 'Už dávno skončil, ale pořád je v tabulce procesů.',
    how: 'Dohraj den z archivu.',
    sprite: bug('#7a9a6a'),
    check: (c) => c.mode === 'archive',
  },
  {
    id: 'cron',
    name: 'Cron job',
    line: 'Každý den ve stejný čas. Spolehlivý jako ty.',
    how: 'Hraj 7 dní v řadě.',
    sprite: bug('#8fa3bf'),
    check: (c) => c.streak >= 7,
  },
]
