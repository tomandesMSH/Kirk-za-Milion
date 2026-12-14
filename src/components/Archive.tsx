import { useEffect } from 'react'
import type { SetScene } from '../App'
import { TIERS } from '../data/world'
import { dateOfDay, dayNumber, questionsForDay } from '../game/daily'
import { total, useStore } from '../game/storage'
import { go } from '../nav'
import { Logo } from './ui'

export default function Archive({ setScene }: { setScene: SetScene }) {
  const s = useStore()
  const today = dayNumber()
  useEffect(() => setScene({ depth: 120, anchor: 0.45, probeX: 0.86 }), [setScene])

  const days = Array.from({ length: Math.max(0, today - 1) }, (_, i) => today - 1 - i)

  return (
    <div className="page">
      <header className="page-head">
        <Logo small />
        <h1>ARCHIV</h1>
        <p className="muted">Starší dny si můžeš dohrát. Do série se nepočítají.</p>
      </header>
      {days.length === 0 && <p className="panel center">Archiv je zatím prázdný. Hra běží teprve první den.</p>}
      <ul className="archive-list">
        {days.map((d) => {
          const daily = s.games['d' + d]
          const arch = s.games['a' + d]
          const done = daily?.finishedAt ? daily : arch?.finishedAt ? arch : null
          const started = !done && (arch?.rounds.length ?? 0) > 0
          const date = dateOfDay(d).toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' })
          return (
            <li key={d}>
              <button type="button" className="archive-row" onClick={() => go(done ? 'vysledky/' + done.id : 'archiv/' + d)}>
                <span className="a-day">#{d}</span>
                <span className="a-date">{date}</span>
                <span className="a-q">{questionsForDay(d)[0]?.q}…</span>
                {done ? (
                  <span className="a-score">
                    <span className="mini-bars">
                      {done.rounds.map((r, i) => (
                        <i key={i} style={{ height: 3 + r.tier / 8 + 'px', background: TIERS[r.tier].color }} />
                      ))}
                    </span>
                    {total(done)} b{done.mode === 'archive' ? ' · archiv' : ''}
                  </span>
                ) : (
                  <span className="a-play">{started ? 'rozehráno ▸' : 'zahrát ▸'}</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
