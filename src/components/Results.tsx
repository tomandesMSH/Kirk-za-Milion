import { useEffect, useMemo, useState } from 'react'
import type { SetScene } from '../App'
import { CREATURES } from '../data/collect'
import { SOURCES, type SourceId } from '../data/feedback'
import { QUESTIONS } from '../data/questions'
import { SCORING_TIERS, TIERS, layerAt, type Tier } from '../data/world'
import { dayNumber, formatCountdown, msToMidnight } from '../game/daily'
import { logbook } from '../game/profile'
import { answerShare, distribution, formatShare, percentileBelow, type Distribution } from '../game/stats'
import { MIN_PLAYERS, flushPending, loadAnswers, loadDayStats, loadHistogram, realShare, useOnline } from '../game/online'
import { currentStreak, total, update, useStore } from '../game/storage'
import { go, unlimitedPath } from '../nav'
import { BellCurve, DiveLog } from './charts'
import { downloadBlob, storyImage } from './storyImage'
import { Logo, SpriteView, TIER_GLYPH, TierTag, useNow } from './ui'

const qById = new Map(QUESTIONS.map((q) => [q.id, q]))

export default function Results({ id, setScene }: { id: string; setScene: SetScene }) {
  const s = useStore()
  const g = s.games[id]
  const today = dayNumber()
  const now = useNow()
  const [open, setOpen] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [imgState, setImgState] = useState<'idle' | 'busy' | 'done' | 'err'>('idle')
  const [suggestion, setSuggestion] = useState('')
  const [sent, setSent] = useState(false)
  const rateKey = g?.mode === 'daily' ? 'd' + g.day : null
  const [comment, setComment] = useState(() => (rateKey && s.ratingComments?.[rateKey]) || '')
  const [commentSent, setCommentSent] = useState(false)
  // Otázka na zdroj zůstane vidět, dokud ji hráč na téhle obrazovce nevyplní (pak ještě s poděkováním).
  const [sourceOpen, setSourceOpen] = useState(false)
  const [source, setSource] = useState<SourceId | null>(null)
  const [sourceDetail, setSourceDetail] = useState('')
  const [sourceSent, setSourceSent] = useState(false)

  const score = g ? total(g) : 0
  useEffect(() => setScene({ depth: score, anchor: 0.45, probeX: 0.86 }), [score, setScene])

  const qs = useMemo(() => (g ? g.qids.map((q) => qById.get(q)!).filter(Boolean) : []), [g])
  const net = useOnline()
  const serverDay = g && g.mode !== 'unlimited' ? g.day : 0
  useEffect(() => {
    if (!serverDay) return
    loadHistogram(serverDay)
    loadDayStats(serverDay)
  }, [serverDay, g?.synced])
  const hist = serverDay ? net.histograms[serverDay] : undefined
  const dayStats = serverDay ? net.stats[serverDay] : undefined
  const real = !!hist && hist.players >= MIN_PLAYERS
  // Slovníky dohraných otázek (u dnešní hry je server pustí až po jejím odeslání).
  useEffect(() => {
    if (g?.finishedAt) loadAnswers(g.qids)
  }, [g?.finishedAt, g?.qids, g?.synced, net.session])
  const lists = useMemo(() => qs.map((q) => net.answers[q.id]), [qs, net.answers])
  const estimate = useMemo(() => (g ? distribution(g.mode === 'unlimited' ? g.id : 'den-' + g.day, lists) : null), [g, lists])
  const dist = useMemo<Distribution | null>(() => (real && hist ? fromHistogram(hist.bins) : estimate), [real, hist, estimate])

  if (!g || !g.finishedAt) {
    return (
      <div className="panel center">
        <p>Tahle hra tu není.</p>
        <button type="button" className="btn-primary" onClick={() => go('')}>
          NA ÚVOD
        </button>
      </div>
    )
  }

  const pct = dist ? percentileBelow(dist, score) : null
  const streak = currentStreak(s, today)
  const lb = logbook(s)
  const tiers = g.rounds.map((r) => r.tier as Tier)
  const title = g.mode === 'daily' ? `DEN #${g.day}` : g.mode === 'archive' ? `ARCHIV · DEN #${g.day}` : 'NEKONEČNÝ REŽIM'
  const unlocked = (g.unlocked ?? []).map((c) => CREATURES.find((x) => x.id === c)).filter((c): c is NonNullable<typeof c> => !!c)

  const shareText = () => {
    const head = g.mode === 'unlimited' ? 'Kirk za Milion ∞' : `Kirk za Milion #${g.day}`
    return `${head} · ${score} b · vrstva ${layerAt(score).name}\n${tiers.map((t) => TIER_GLYPH[t]).join('')}\n${window.location.origin}${window.location.pathname}`
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const makeImage = async () => {
    setImgState('busy')
    try {
      const blob = await storyImage({ title, score, tiers, percentile: pct, streak: g.mode === 'daily' ? streak : 0 })
      downloadBlob(blob, `kirk-za-milion-${g.mode === 'unlimited' ? 'nekonecno' : g.day}.png`)
      setImgState('done')
    } catch {
      setImgState('err')
    }
  }

  return (
    <div className="results">
      <header className="results-head">
        <Logo small />
        <span className="kicker">{title} · DOKONČENO</span>
      </header>

      <section className="panel score-panel">
        <div className="big-score">{score}</div>
        <div className="score-layer">
          vrstva <b>{layerAt(score).name}</b>
        </div>
        {dist && <BellCurve dist={dist} score={score} />}
        {pct !== null && (
          <div className="pct">
            HLOUBĚJI NEŽ {pct} % HRÁČŮ <small>{real ? `(${hist!.players} hráčů)` : '(odhad)'}</small>
          </div>
        )}
      </section>

      {unlocked.length > 0 && (
        <section className="panel unlocked">
          <h2>{unlocked.length === 1 ? 'NOVÝ TVOR VE SBÍRCE' : 'NOVÍ TVOROVÉ VE SBÍRCE'}</h2>
          <div className="creature-row">
            {unlocked.map((c) => (
              <div key={c.id} className="creature-card">
                <SpriteView sprite={c.sprite} scale={5} />
                <b>{c.name}</b>
                <small>{c.line}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <h2>
          GRAF PONORU <small>hlouběji = vzácnější</small>
        </h2>
        <DiveLog tiers={tiers} />
      </section>

      <section className="panel">
        <h2>
          ÚLOVKY <small>ťukni na kolo a uvidíš všechny odpovědi</small>
        </h2>
        <ol className="rounds">
          {g.rounds.map((r, i) => {
            const q = qById.get(r.qid)
            if (!q) return null
            const list = net.answers[q.id]
            const mine = r.canonical ? list?.find((a) => a.canonical === r.canonical) : undefined
            const isOpen = open === i
            return (
              <li key={i} className={'round' + (isOpen ? ' open' : '')}>
                <button type="button" className="round-head" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
                  <span className="round-n">{i + 1}</span>
                  <span className="round-q">
                    <span className="round-question">{q.q}</span>
                    <span className="round-answer">{r.canonical ?? (r.input || '—')}</span>
                    {mine && (() => {
                      const rs = realShare(dayStats, q.id, mine.canonical)
                      return <span className="round-share">totéž {rs !== null ? formatShare(rs) : `~${formatShare(answerShare(mine))}`} hráčů{rs !== null ? '' : ' (odhad)'}</span>
                    })()}
                  </span>
                  <span className="round-pts" style={{ color: TIERS[r.tier].color }}>
                    {r.tier}
                  </span>
                </button>
                {isOpen && !list && <div className="round-all muted">Načítám odpovědi…</div>}
                {isOpen && list && (
                  <div className="round-all">
                    {[...SCORING_TIERS].reverse().map((t) => {
                      const inTier = list.filter((a) => a.tier === t)
                      if (!inTier.length) return null
                      return (
                        <div key={t} className="tier-group">
                          <TierTag tier={t} />
                          <p>
                            {inTier.map((a, k) => (
                              <span key={a.canonical} className={a === mine ? 'mine' : ''}>
                                {a.canonical}
                                {k < inTier.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      <section className="panel actions">
        <div className="btn-row">
          <button type="button" className="btn-primary" onClick={copy}>
            {copied ? 'ZKOPÍROVÁNO ✓' : 'KOPÍROVAT VÝSLEDEK'}
          </button>
          <button type="button" className="btn-secondary" onClick={makeImage} disabled={imgState === 'busy'}>
            {imgState === 'busy' ? 'KRESLÍM…' : imgState === 'done' ? 'OBRÁZEK STAŽEN ✓' : 'OBRÁZEK DO STORIES'}
          </button>
        </div>
        {imgState === 'err' && <p className="error">Obrázek se nepodařilo připravit.</p>}
        <div className="btn-row">
          <button type="button" className="btn-secondary" onClick={() => go(unlimitedPath(today))}>
            HRÁT DÁL ∞
          </button>
          <button type="button" className="btn-secondary" onClick={() => go('archiv')}>
            ARCHIV ⟲
          </button>
          <button type="button" className="btn-secondary" onClick={() => go('profil')}>
            PROFIL
          </button>
        </div>
      </section>

      <section className="panel logbook">
        <h2>DENÍK</h2>
        <p>
          SÉRIE {streak} · ODEHRÁNO {lb.played} · PRŮMĚR {lb.avg} · NEJLEPŠÍ {lb.best}
        </p>
        {g.mode === 'daily' && (
          <p className="countdown">
            DALŠÍ DEN ZA <b>{formatCountdown(msToMidnight(now))}</b>
          </p>
        )}
      </section>

      {(rateKey || !s.source || sourceOpen) && (
      <section className="panel feedback">
        {rateKey && (
          <>
            <h2>JAK SE TI DNES HRÁLO?</h2>
            <div className="rating" role="radiogroup" aria-label="Hodnocení 1 až 5 hvězdiček">
              {[1, 2, 3, 4, 5].map((n) => {
                const cur = s.ratings[rateKey] ?? 0
                return (
                  <button
                    type="button"
                    key={n}
                    role="radio"
                    aria-checked={cur === n}
                    aria-label={`${n} z 5`}
                    title={`${n} z 5`}
                    className={n <= cur ? 'on' : ''}
                    onClick={() => {
                      update((d) => {
                        d.ratings[rateKey] = n
                        d.ratingsSent = (d.ratingsSent ?? []).filter((k) => k !== rateKey)
                      })
                      void flushPending()
                    }}
                  >
                    ★
                  </button>
                )
              })}
            </div>
            <small className="muted">nepovinné · 1 = nuda · 5 = paráda</small>
            <form
              className="suggest"
              onSubmit={(e) => {
                e.preventDefault()
                const text = comment.trim()
                if (text === (s.ratingComments?.[rateKey] ?? '')) return
                update((d) => {
                  const all = { ...(d.ratingComments ?? {}) }
                  if (text) all[rateKey] = text
                  else delete all[rateKey]
                  d.ratingComments = all
                  d.ratingsSent = (d.ratingsSent ?? []).filter((k) => k !== rateKey)
                })
                void flushPending()
                setCommentSent(true)
              }}
            >
              <label htmlFor="comment">Komentář (nepovinné)</label>
              <textarea
                id="comment"
                rows={3}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value)
                  setCommentSent(false)
                }}
                placeholder="Co se ti líbilo, co ne, která otázka byla mimo…"
                maxLength={500}
              />
              <div className="suggest-row end">
                <small className="muted">{comment.length}/500</small>
                <button type="submit" className="btn-secondary">
                  ODESLAT
                </button>
              </div>
              {commentSent && <small className="ok">Díky, komentář jsme uložili.</small>}
            </form>
          </>
        )}

        {(!s.source || sourceOpen) && (
          <form
            className="suggest source"
            onSubmit={(e) => {
              e.preventDefault()
              if (!source) return
              const detail = sourceDetail.trim() || undefined
              setSourceOpen(true)
              update((d) => {
                d.source = { id: source, detail }
              })
              void flushPending()
              setSourceSent(true)
            }}
          >
            <span className="label" id="source-label">
              Jak ses o hře dozvěděl/a? <span className="muted">(nepovinné)</span>
            </span>
            <div className="chips" role="radiogroup" aria-labelledby="source-label">
              {SOURCES.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  role="radio"
                  aria-checked={source === o.id}
                  className={source === o.id ? 'on' : ''}
                  onClick={() => {
                    setSource(o.id)
                    setSourceSent(false)
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {source && (
              <div className="suggest-row">
                <input
                  value={sourceDetail}
                  onChange={(e) => {
                    setSourceDetail(e.target.value)
                    setSourceSent(false)
                  }}
                  placeholder="upřesnění, třeba kde přesně (nepovinné)"
                  aria-label="Upřesnění"
                  maxLength={100}
                />
                <button type="submit" className="btn-secondary">
                  ULOŽIT
                </button>
              </div>
            )}
            {sourceSent && <small className="ok">Díky! Pomůže nám to zjistit, kudy hra chodí.</small>}
          </form>
        )}

        {rateKey && (
          <form
            className="suggest"
            onSubmit={(e) => {
              e.preventDefault()
              const text = suggestion.trim()
              if (!text) return
              update((d) => {
                d.suggestions.push({ text, at: Date.now() })
              })
              void flushPending()
              setSuggestion('')
              setSent(true)
            }}
          >
            <label htmlFor="suggest">Máš nápad na otázku?</label>
            <div className="suggest-row">
              <input id="suggest" value={suggestion} onChange={(e) => setSuggestion(e.target.value)} placeholder="třeba: Napiš linuxovou distribuci" maxLength={120} />
              <button type="submit" className="btn-secondary">
                ULOŽIT
              </button>
            </div>
            {sent && <small className="ok">Díky, návrh jsme uložili.</small>}
          </form>
        )}
      </section>
      )}

      <section className="panel soon-teaser">
        <button type="button" className="link" onClick={() => go('pripravujeme')}>
          Připravujeme: horký brambor · párty na TV ▸
        </button>
      </section>
    </div>
  )
}

/** Rozložení ze serverových přihrádek (po 20 bodech) do tvaru, který umí graf i percentil. */
function fromHistogram(bins: number[]): Distribution {
  const totals: number[] = []
  bins.forEach((n, i) => {
    for (let k = 0; k < n; k++) totals.push(i * 20 + ((k + 0.5) / n) * 20)
  })
  return { totals: Float64Array.from(totals), histogram: bins, binSize: 20 }
}
