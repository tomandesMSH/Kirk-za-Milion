import { useEffect, useMemo, useState } from 'react'
import type { SetScene } from '../App'
import { LAYERS, TIERS, layerAt, type Tier } from '../data/world'
import { monthSummary, playerType } from '../game/profile'
import { finishedGames, total, useStore } from '../game/storage'
import { go } from '../nav'
import { downloadBlob, storyImage } from './storyImage'
import { Logo } from './ui'

function monthName(y: number, m: number) {
  return new Date(y, m, 1).toLocaleDateString('cs-CZ', { month: 'long' })
}

function streakQuip(n: number) {
  if (n >= 28) return 'Celý měsíc v kuse. To už není zvyk, to je cron job.'
  if (n >= 14) return 'Dva týdny v kuse. Začíná to být podezřelé.'
  if (n >= 7) return 'Týden v kuse. Celý sprint bez výpadku.'
  if (n >= 3) return 'Pár dní v řadě. Uptime slušný, SLA by to ještě nesplnilo.'
  return 'Série krátká jako trpělivost při code review.'
}

export default function Wrapped({ month, setScene }: { month?: string; setScene: SetScene }) {
  const s = useStore()
  const now = new Date()
  const [y, m] = month && /^\d{4}-\d{2}$/.test(month) ? [Number(month.slice(0, 4)), Number(month.slice(5)) - 1] : [now.getFullYear(), now.getMonth()]
  const sum = useMemo(() => monthSummary(s, y, m), [s, y, m])
  const [card, setCard] = useState(0)
  const [img, setImg] = useState<'idle' | 'busy' | 'done'>('idle')
  useEffect(() => setScene({ depth: sum.bestGame ? total(sum.bestGame) : 0, anchor: 0.45, probeX: 0.86 }), [sum, setScene])

  const months = useMemo(() => {
    const set = new Set(finishedGames(s).filter((g) => g.mode !== 'unlimited').map((g) => {
      const d = new Date(g.startedAt)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    }))
    return [...set].sort().reverse()
  }, [s])

  const name = monthName(y, m)
  const type = playerType(s)
  const layersCrossed = sum.games.reduce((a, g) => a + LAYERS.indexOf(layerAt(total(g))) + 1, 0)

  const cards: { title: string; body: React.ReactNode }[] = sum.games.length
    ? [
        {
          title: `Tvůj ${name}`,
          body: (
            <>
              <div className="w-big">{sum.games.length}</div>
              <p>{sum.games.length === 1 ? 'ponor' : sum.games.length < 5 ? 'ponory' : 'ponorů'} a dohromady {sum.totalPoints} bodů.</p>
              <p className="muted">Ťukni dál a uvidíš, jak hluboko ses dostal/a.</p>
            </>
          ),
        },
        {
          title: 'Prošel/prošla jsi',
          body: (
            <>
              <div className="w-big">{layersCrossed}</div>
              <p>vrstvami stacku. Od tlačítek až k registrům, pořád dokola.</p>
              {sum.firstAnswer && (
                <p className="muted">
                  Začalo to odpovědí „{sum.firstAnswer.text}“ za {sum.firstAnswer.tier} b.
                </p>
              )}
            </>
          ),
        },
        {
          title: 'Nejhlubší ponor',
          body: sum.bestGame && (
            <>
              <div className="w-big">{total(sum.bestGame)}</div>
              <p>
                až do vrstvy <b>{sum.deepestLayer}</b>.
              </p>
            </>
          ),
        },
        {
          title: 'Nejvzácnější úlovek',
          body: sum.bestAnswer ? (
            <>
              <div className="w-answer" style={{ color: TIERS[sum.bestAnswer.tier as Tier].color }}>
                „{sum.bestAnswer.text}“
              </div>
              <p>
                {TIERS[sum.bestAnswer.tier as Tier].long} · {sum.bestAnswer.tier} b
              </p>
              <p className="muted">{sum.bestAnswer.q}</p>
            </>
          ) : (
            <p>Tento měsíc žádný úlovek. I ryby mají špatné dny.</p>
          ),
        },
        {
          title: 'Nejdelší série',
          body: (
            <>
              <div className="w-big">{sum.longestRun}</div>
              <p>{sum.longestRun === 1 ? 'den' : sum.longestRun < 5 ? 'dny' : 'dní'} v řadě.</p>
              <p className="muted">{streakQuip(sum.longestRun)}</p>
            </>
          ),
        },
        {
          title: 'Tvoje vrstvy',
          body: (
            <>
              {sum.topTopic ? (
                <p>
                  Nejhlouběji klesáš v tématu <b>{sum.topTopic}</b>.
                </p>
              ) : (
                <p>Na nejsilnější téma je zatím málo dat.</p>
              )}
              {sum.weakTopic && <p className="muted">Nejmíň ti sedělo téma {sum.weakTopic}. Příští měsíc odveta.</p>}
              <p className="muted">
                {sum.timeouts}× timeout · {sum.copyPaste}× copy-paste
              </p>
            </>
          ),
        },
        {
          title: 'Jaký jsi ajťák',
          body: type ? (
            <>
              <div className="w-answer">{type.name}</div>
              <p>{type.line}</p>
            </>
          ) : (
            <p>Na typ hráče potřebuješ aspoň 3 hry za poslední 4 týdny.</p>
          ),
        },
      ]
    : [
        {
          title: `Tvůj ${name}`,
          body: (
            <>
              <p>V tomhle měsíci zatím žádný ponor. Další den je nová šance.</p>
              <button type="button" className="btn-primary" onClick={() => go('')}>
                NA ÚVOD
              </button>
            </>
          ),
        },
      ]

  const c = cards[Math.min(card, cards.length - 1)]

  const share = async () => {
    setImg('busy')
    const best = sum.bestGame
    const blob = await storyImage({
      title: `WRAPPED · ${name.toUpperCase()} ${y}`,
      score: sum.totalPoints,
      tiers: best ? best.rounds.map((r) => r.tier as Tier) : [],
      percentile: null,
      streak: sum.longestRun,
      lines: [`${sum.games.length} ponorů`, sum.bestAnswer ? `nejvzácnější: „${sum.bestAnswer.text}“` : '', type ? `typ: ${type.name}` : ''].filter(Boolean),
    })
    downloadBlob(blob, `kirk-za-milion-wrapped-${y}-${m + 1}.png`)
    setImg('done')
  }

  return (
    <div className="page wrapped">
      <header className="page-head">
        <Logo small />
        <h1>WRAPPED · {name.toUpperCase()} {y}</h1>
        {months.length > 1 && (
          <div className="month-pick">
            {months.map((k) => (
              <button type="button" key={k} className={'chip' + (k === `${y}-${String(m + 1).padStart(2, '0')}` ? ' on' : '')} onClick={() => go('wrapped/' + k)}>
                {monthName(Number(k.slice(0, 4)), Number(k.slice(5)) - 1)} {k.slice(0, 4)}
              </button>
            ))}
          </div>
        )}
      </header>

      <section className="panel w-card" onClick={() => setCard((i) => Math.min(cards.length - 1, i + 1))}>
        <div className="w-dots">
          {cards.map((_, i) => (
            <i key={i} className={i <= card ? 'on' : ''} />
          ))}
        </div>
        <h2>{c.title}</h2>
        <div className="w-body">{c.body}</div>
      </section>

      <div className="btn-row">
        <button type="button" className="btn-secondary" disabled={card === 0} onClick={() => setCard((i) => Math.max(0, i - 1))}>
          ◂ ZPĚT
        </button>
        {card < cards.length - 1 ? (
          <button type="button" className="btn-primary" onClick={() => setCard((i) => i + 1)}>
            DÁL ▸
          </button>
        ) : (
          sum.games.length > 0 && (
            <button type="button" className="btn-primary" onClick={share} disabled={img === 'busy'}>
              {img === 'done' ? 'STAŽENO ✓' : img === 'busy' ? 'KRESLÍM…' : 'SDÍLET WRAPPED'}
            </button>
          )
        )}
      </div>
    </div>
  )
}
