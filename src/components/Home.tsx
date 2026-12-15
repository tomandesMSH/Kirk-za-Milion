import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { SetScene } from '../App'
import { SCORING_TIERS, TIERS } from '../data/world'
import { dayNumber, formatCountdown, msToMidnight, questionsForDay } from '../game/daily'
import { formatShare, mostCommon, pearl } from '../game/stats'
import { isOnline, loadAnswers, loadDayStats, useOnline } from '../game/online'
import type { QuestionDef } from '../data/questions'
import { currentStreak, total, useStore } from '../game/storage'
import { QUESTIONS } from '../data/questions'
import { go, unlimitedPath } from '../nav'
import { Logo, useNow } from './ui'

const qById = new Map(QUESTIONS.map((q) => [q.id, q]))

export default function Home({ setScene }: { setScene: SetScene }) {
  const s = useStore()
  const now = useNow()
  const today = dayNumber(now)
  const [rules, setRules] = useState(false)
  const [yOpen, setYOpen] = useState(false)
  const game = s.games['d' + today]
  const finished = !!game?.finishedAt
  const inProgress = !!game && !finished && game.rounds.length > 0
  const streak = currentStreak(s, today)

  // Hlavní panel scény (lišta se START) má být těsně nad nadpisem, ať je obrazovka jakákoli.
  const titleRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const place = () => {
      const el = titleRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY
      setScene({ depth: 0, anchor: Math.max(0.05, (top - 34) / window.innerHeight) })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [setScene])

  // „Včera“: perla a nejčastější odpověď ze včerejška
  const yDay = today - 1
  const yQs = useMemo(() => (yDay >= 1 ? questionsForDay(yDay) : []), [yDay])
  const yGame = s.games['d' + yDay]
  const yBest = yGame?.finishedAt ? [...yGame.rounds].filter((r) => r.canonical).sort((a, b) => b.tier - a.tier)[0] : undefined
  const featured = yQs[0]
  const net = useOnline()
  useEffect(() => {
    if (yDay < 1) return
    loadDayStats(yDay)
    loadAnswers(yQs.map((q) => q.id))
  }, [yDay, yQs, net.session])
  const yStats = net.stats[yDay]

  // Skutečná čísla ze serveru, když jich je dost; jinak odhad ze slovníku.
  const yInfo = (q: QuestionDef) => {
    const counts = yStats?.counts.get(q.id)
    const tot = yStats?.totals.get(q.id)
    if (counts && tot) {
      const given = [...counts.entries()].filter(([c]) => c)
      const top = given.sort((a, b) => b[1].count - a[1].count)[0]
      const rare = given.filter(([, v]) => v.tier >= 85).sort((a, b) => a[1].count - b[1].count || b[1].tier - a[1].tier)[0]
      if (top) return { common: top[0], share: formatShare(top[1].count / tot), pearl: rare?.[0] ?? pearl(net.answers[q.id])?.canonical ?? '…', real: true }
    }
    const mc = mostCommon(net.answers[q.id])
    return { common: mc?.answer.canonical ?? '…', share: mc ? '~' + formatShare(mc.share) : '', pearl: pearl(net.answers[q.id])?.canonical ?? '…', real: false }
  }

  return (
    <div className="home">
      <div className="home-title" ref={titleRef}>
        <Logo />
        <sup className="day-no">#{today}</sup>
      </div>
      <div className="home-intro">
        <p className="lead">Napiš odpověď, na kterou ostatní ajťáci nepřijdou.</p>
        <p className="muted">7 otázek z IT · 25 sekund · od UI až ke křemíku</p>
        <button type="button" className="link" onClick={() => setRules((r) => !r)} aria-expanded={rules}>
          {rules ? 'Skrýt pravidla' : 'Pravidla'}
        </button>
      </div>
      {rules && (
        <section className="panel rules">
          <p>
            Hledáme <b>správné, ale nečekané</b> odpovědi. Čím méně lidí napíše totéž, tím víc bodů a tím hlouběji tvoje sonda klesne stackem.
          </p>
          <p>Každý den 7 otázek, na každou 25 sekund. Špatnou odpověď můžeš opravit, dokud běží čas.</p>
          <ul className="tier-list">
            {SCORING_TIERS.map((t) => (
              <li key={t}>
                <b style={{ color: TIERS[t].color }}>
                  {TIERS[t].long} ({t} b)
                </b>{' '}
                – {TIERS[t].desc}
              </li>
            ))}
          </ul>
          <p>
            Dno stacku je 700 bodů. Denní ponor máš <b>jen jednou</b>, trénovat můžeš v nekonečném režimu a v archivu.
          </p>
        </section>
      )}

      {finished ? (
        <div className="home-done">
          <button type="button" className="btn-primary big" onClick={() => go('vysledky/d' + today)}>
            TVOJE VÝSLEDKY · {total(game!)} b
          </button>
          <p className="countdown">
            nový ponor za <b>{formatCountdown(msToMidnight(now))}</b>
          </p>
        </div>
      ) : (
        <button type="button" className="btn-primary big play-btn" onClick={() => go('hra')}>
          {inProgress ? '▼ POKRAČOVAT ▼' : '▼ HRÁT ▼'}
          {streak > 0 && <span className="streak-badge" title="Série dní v řadě">{streak}</span>}
        </button>
      )}

      {featured && (
        <section className={'panel yesterday' + (yOpen ? ' open' : '')}>
          <button type="button" className="y-head" onClick={() => setYOpen((o) => !o)} aria-expanded={yOpen}>
            Včera: perla „{yInfo(featured).pearl}“ {yOpen ? '▾' : '▸'}
          </button>
          {yOpen && (
            <div className="y-body">
              {yQs.map((q) => {
                const info = yInfo(q)
                const mine = yGame?.rounds.find((r) => r.qid === q.id)
                return (
                  <div key={q.id} className="y-q">
                    <div className="y-question">{q.q}</div>
                    <div className="y-line">
                      nejčastěji <b>{info.common}</b> <small>{info.share}{info.real ? '' : ' odhad'}</small> · perla <b style={{ color: TIERS[100].color }}>{info.pearl}</b>
                      {mine && (
                        <>
                          {' '}
                          · ty <b style={{ color: TIERS[mine.tier].color }}>{mine.canonical ?? '—'}</b>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
              {yBest && (
                <p className="y-best">
                  Tvoje nejvzácnější včerejší odpověď: <b style={{ color: TIERS[yBest.tier].color }}>{yBest.canonical}</b> ({yBest.tier} b) u otázky „{qById.get(yBest.qid)?.q}“
                </p>
              )}
              <button type="button" className="link" onClick={() => go(yGame?.finishedAt ? 'vysledky/d' + yDay : 'archiv/' + yDay)}>
                {yGame?.finishedAt ? 'zobrazit včerejší výsledky ▸' : 'zahrát si včerejšek v archivu ▸'}
              </button>
            </div>
          )}
        </section>
      )}

      <nav className="home-links" aria-label="Další režimy">
        <button type="button" className="tile" onClick={() => go(unlimitedPath(today))}>
          <b>∞</b>
          <span>Nekonečný režim</span>
        </button>
        <button type="button" className="tile" onClick={() => go('archiv')}>
          <b>⟲</b>
          <span>Archiv</span>
        </button>
        <button type="button" className="tile" onClick={() => go('profil')}>
          <b>◉</b>
          <span>Profil</span>
        </button>
        <button type="button" className="tile" onClick={() => go('wrapped')}>
          <b>▤</b>
          <span>Wrapped</span>
        </button>
      </nav>

      <button type="button" className="link soon-link" onClick={() => go('pripravujeme')}>
        Připravujeme: horký brambor · párty na TV ▸
      </button>
      <a className="legal-link" href="#/soukromi">soukromí a podmínky</a>
      <footer className="foot">{isOnline() ? 'Statistiky jsou ze skutečných her. Dokud je hráčů málo, ukazujeme odhad.' : 'Offline režim · statistiky ostatních hráčů jsou odhad'}</footer>
    </div>
  )
}
