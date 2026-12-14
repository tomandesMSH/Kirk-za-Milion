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
        'X.........',
        'XX........',
        'XWX.......',
        'XWWX......',
        'XWWWX.....',
        'XWWWWX....',
        'XWWWWWX...',
        'XWWWWWWX..',
        'XWWWXXXXX.',
        'XWXXWX....',
        'XX..XWX...',
        '.....XWX..',
        '......XX..',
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
]
