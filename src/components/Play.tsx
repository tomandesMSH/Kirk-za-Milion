import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SetScene } from '../App'
import { CREATURES } from '../data/collect'
import type { QuestionDef } from '../data/questions'
import { MISS_FLAVOR_REJECT, TIERS, layerAt, type Tier } from '../data/world'
import { ROUNDS, ROUND_SECONDS, dayNumber, hashString } from '../game/daily'
import type { Answer } from '../game/match'
import { descentMs } from './Scene'
import { sfx } from '../game/sound'
import { checkAnswer, fetchShare, flushPending, isOnline, probeRound, startRound as startServerRound, submitGame } from '../game/online'
import { formatShare } from '../game/stats'
import { currentStreak, finishedGames, getState, total, update, useStore, type GameRecord, type Mode, type RoundRecord } from '../game/storage'
import { go } from '../nav'
import { Logo } from './ui'

interface Props {
  mode: Mode
  day: number
  questions: QuestionDef[]
  setScene: SetScene
}

type Phase = 'intro' | 'countdown' | 'question' | 'dropping' | 'sinking' | 'reveal'

interface Reveal {
  tier: Tier
  canonical: string | null
  input: string
  fuzzy: boolean
  /** Kolo už proběhlo dřív (jiné zařízení), jen přebíráme výsledek ze serveru. */
  earlier: boolean
  share: number
  /** Skutečný podíl ze serveru (jinak je share odhad). */
  real: boolean
  flavor: string
  prevLayer: string
  newLayer: string
}

const ROUND_MS = ROUND_SECONDS * 1000
// Sonda stojí na 40 % výšky, čáry úrovní jsou pod ní.
const PROBE_AT = 0.4
const LINE_TOP: Record<number, number> = { 10: 47, 15: 53, 30: 60, 60: 67, 85: 74, 100: 81 }
const LINE_TIERS = [10, 15, 30, 60, 85, 100] as const

function pick<T>(arr: T[], seed: string): T {
  return arr[hashString(seed) % arr.length]
}

export function gameIdFor(mode: Mode, day: number, qs: QuestionDef[]): string {
  if (mode === 'daily') return 'd' + day
  if (mode === 'archive') return 'a' + day
  return 'u' + hashString(qs.map((q) => q.id).join('~')).toString(36)
}

export default function Play({ mode, day, questions, setScene }: Props) {
  const id = useMemo(() => gameIdFor(mode, day, questions), [mode, day, questions])
  const store = useStore()
  const record: GameRecord | undefined = store.games[id]
  const isNewbie = finishedGames(store).length < 3

  // Přerušené kolo (obnovení stránky během odpočtu) se počítá jako timeout.
  const phaseRef = useRef<Phase>('intro')
  useEffect(() => {
    const g = getState().games[id]
    if (g?.finishedAt) {
      window.location.replace('#/vysledky/' + id)
      return
    }
    // Jen při skutečném novém načtení (ne když kolo pořád běží, např. po hot reloadu).
    if (phaseRef.current === 'intro' && g && g.activeRound !== undefined && g.activeRound === g.rounds.length) {
      update((d) => {
        const r = d.games[id]
        r.rounds.push({ qid: questions[r.rounds.length].id, input: '', canonical: null, tier: 0, fuzzy: false, timeMs: ROUND_MS, tries: 0 })
        r.activeRound = undefined
      })
    }
  }, [id, questions])

  const done = record?.rounds.length ?? 0
  const [roundIdx, setRoundIdx] = useState(done)
  const [phase, setPhase] = useState<Phase>('intro')
  const [count, setCount] = useState(3)
  const [input, setInput] = useState('')
  const [remaining, setRemaining] = useState(ROUND_MS)
  const [tries, setTries] = useState(0)
  const [rejected, setRejected] = useState<string | null>(null)
  const [reported, setReported] = useState(false)
  const [shake, setShake] = useState(0)
  const [checking, setChecking] = useState(false)
  // Během kontroly na serveru nenecháme kolo vypršet – rozhodne odpověď serveru.
  const checkingRef = useRef(false)
  const [netError, setNetError] = useState<string | null>(null)
  phaseRef.current = phase
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [dropTo, setDropTo] = useState<number | null>(null)
  const deadline = useRef(0)
  const lastTick = useRef(99)
  const inputRef = useRef<HTMLInputElement>(null)
  const finishing = useRef(false)

  // Na úvodní obrazovce držíme číslo kola podle uloženého postupu.
  useEffect(() => {
    if (phase === 'intro') setRoundIdx(done)
  }, [done, phase])

  const points = record ? total(record) : 0
  const q = questions[Math.min(roundIdx, questions.length - 1)]

  useEffect(() => {
    if (phase === 'intro') setScene({ depth: points, anchor: points === 0 ? 0.26 : 0.2 })
    // Během pádu slova sonda ještě stojí, klesne až potom.
    else setScene({ depth: phase === 'dropping' && reveal ? points - reveal.tier : points, anchor: PROBE_AT })
  }, [phase, points, reveal, setScene])

  const startRound = useCallback(
    (idx: number) => {
      update((d) => {
        if (!d.games[id]) {
          d.games[id] = { id, mode, day, qids: questions.map((x) => x.id), rounds: [], startedAt: Date.now() }
        }
        d.games[id].activeRound = idx
      })
      if (mode === 'daily') void startServerRound(day, idx)
      deadline.current = Date.now() + ROUND_MS
      lastTick.current = 99
      finishing.current = false
      setRoundIdx(idx)
      setRemaining(ROUND_MS)
      setTries(0)
      setInput('')
      setRejected(null)
      setReported(false)
      setChecking(false)
      setNetError(null)
      setReveal(null)
      setDropTo(null)
      setPhase('question')
      setTimeout(() => inputRef.current?.focus(), 30)
    },
    [id, mode, day, questions],
  )

  const begin = () => {
    sfx.start()
    setPhase('countdown')
    setCount(3)
  }

  useEffect(() => {
    if (phase !== 'countdown') return
    if (count <= 0) {
      startRound(roundIdx)
      return
    }
    sfx.tick(false)
    const t = setTimeout(() => setCount((c) => c - 1), 800)
    return () => clearTimeout(t)
  }, [phase, count, startRound, roundIdx])

  const finishRound = useCallback(
    (m: { answer: Answer; fuzzy: boolean } | null, typed: string, triesSoFar: number, earlier = false) => {
      if (finishing.current) return
      // Kolo už je zapsané (např. jiná instance komponenty) – nic neukládáme podruhé.
      if ((getState().games[id]?.rounds.length ?? 0) !== roundIdx) return
      finishing.current = true
      const timeMs = earlier ? ROUND_MS : Math.min(ROUND_MS, ROUND_MS - (deadline.current - Date.now()))
      const tier: Tier = m ? m.answer.tier : 0
      const before = record ? total(record) : 0
      const round: RoundRecord = {
        qid: q.id,
        input: typed,
        canonical: m ? m.answer.canonical : null,
        tier,
        fuzzy: m?.fuzzy ?? false,
        timeMs,
        tries: triesSoFar + (m ? 1 : 0),
      }
      update((d) => {
        const r = d.games[id]
        r.rounds.push(round)
        r.activeRound = undefined
      })
      setReveal({
        tier,
        canonical: round.canonical,
        input: typed,
        fuzzy: round.fuzzy,
        earlier,
        share: m ? m.answer.est : 0,
        real: false,
        flavor: pick(TIERS[tier].flavor, q.id + tier + day),
        prevLayer: layerAt(before).name,
        newLayer: layerAt(before + tier).name,
      })
      if (m && day > 0) {
        void fetchShare(day, q.id, m.answer.canonical).then((share) => {
          if (share !== null) setReveal((r) => (r && r.canonical === m.answer.canonical ? { ...r, share, real: true } : r))
        })
      }
      setPhase('dropping')
      setDropTo(tier ? LINE_TOP[tier] : 30)
      const passed = LINE_TIERS.filter((t) => t <= tier)
      passed.forEach((_, i) => setTimeout(() => sfx.passLine(i), 180 + i * 170))
      if (tier) setTimeout(() => sfx.sink(), 120)
      const fall = tier ? 450 + passed.length * 190 : 700
      if (tier) {
        setTimeout(() => setPhase('sinking'), fall + 120)
        setTimeout(() => {
          setPhase('reveal')
          sfx.tier(tier)
        }, fall + 120 + descentMs(tier))
      } else {
        setTimeout(() => {
          setPhase('reveal')
          sfx.tier(tier)
        }, fall)
      }
    },
    [q, id, record, day, roundIdx],
  )

  // Kolo otevřené dřív na jiném zařízení má na serveru starý začátek. Zjistíme to hned,
  // ať hráč nepíše odpověď, kterou by server stejně odmítl jako pozdní.
  const finishRef = useRef(finishRound)
  finishRef.current = finishRound
  const questionsRef = useRef(questions)
  questionsRef.current = questions
  useEffect(() => {
    if (phase !== 'question' || mode !== 'daily') return
    let live = true
    probeRound(day, roundIdx, questionsRef.current[roundIdx]).then(
      (res) => {
        // Když už běží odeslaná odpověď, rozhodne ona.
        if (!live || checkingRef.current) return
        if (res.ok) finishRef.current({ answer: res.answer, fuzzy: res.fuzzy }, res.answer.canonical, 0, true)
        else if (res.reason === 'time') finishRef.current(null, '', 0, true)
        else if (res.reason === 'done') setNetError('Tenhle den už máš odehraný na jiném zařízení.')
      },
      (x) => console.warn('[hra] stav kola', (x as Error).message),
    )
    return () => {
      live = false
    }
  }, [phase, mode, day, roundIdx])

  // časovač
  useEffect(() => {
    if (phase !== 'question') return
    const t = window.setInterval(() => {
      const rem = deadline.current - Date.now()
      setRemaining(Math.max(0, rem))
      const sec = Math.ceil(rem / 1000)
      if (sec <= 5 && sec >= 1 && sec !== lastTick.current) {
        lastTick.current = sec
        sfx.tick(true)
      }
      if (rem <= 0 && !checkingRef.current) finishRound(null, '', tries)
    }, 100)
    return () => window.clearInterval(t)
  }, [phase, finishRound, tries])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (phase !== 'question' || checking) return
    const typed = input.trim()
    if (!typed) return
    setChecking(true)
    checkingRef.current = true
    setNetError(null)
    let res
    try {
      res = await checkAnswer(mode, day, roundIdx, q, typed)
    } catch (x) {
      setChecking(false)
      checkingRef.current = false
      setNetError('Server teď neodpovídá. Zkus to znovu.')
      console.warn('[hra] kontrola odpovědi', (x as Error).message)
      return
    }
    setChecking(false)
    checkingRef.current = false
    if (phaseRef.current !== 'question') return
    if (res.ok) return finishRound({ answer: res.answer, fuzzy: res.fuzzy }, typed, tries)
    if (res.reason === 'time' || Date.now() >= deadline.current) return finishRound(null, typed, tries)
    if (res.reason === 'done') {
      setNetError('Tenhle den už máš odehraný na jiném zařízení.')
      return
    }
    sfx.reject()
    setTries((n) => n + 1)
    setRejected(typed)
    setReported(false)
    setShake((n) => n + 1)
    setInput('')
  }

  const finishGame = useCallback(() => {
    const s = getState()
    const g = s.games[id]
    const today = dayNumber()
    const streakAfter = mode === 'daily' ? currentStreak({ ...s, games: { ...s.games, [id]: { ...g, finishedAt: Date.now() } } }, today) : currentStreak(s, today)
    const ctx = { rounds: g.rounds, mode, streak: streakAfter }
    const fresh = CREATURES.filter((c) => !s.creatures[c.id] && c.check(ctx)).map((c) => c.id)
    update((d) => {
      const r = d.games[id]
      r.finishedAt = Date.now()
      r.unlocked = fresh
      fresh.forEach((c) => (d.creatures[c] = Date.now()))
      if (mode === 'unlimited') {
        d.unlimitedCount++
        // Držíme jen posledních 20 nekonečných her.
        const old = Object.values(d.games)
          .filter((x) => x.mode === 'unlimited')
          .sort((a, b) => b.startedAt - a.startedAt)
          .slice(20)
        old.forEach((x) => delete d.games[x.id])
      }
    })
    if (fresh.length) sfx.unlockItem()
    if (mode === 'daily') void submitGame(getState().games[id])
    go('vysledky/' + id)
  }, [id, mode])

  const descend = useCallback(() => {
    sfx.click()
    if (roundIdx + 1 >= ROUNDS || roundIdx + 1 >= questions.length) finishGame()
    else startRound(roundIdx + 1)
  }, [roundIdx, questions.length, finishGame, startRound])

  useEffect(() => {
    if (phase !== 'reveal') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        descend()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, descend])

  // Po odmítnutí se formulář kvůli animaci vytvoří znovu – vrátíme do něj kurzor.
  useEffect(() => {
    if (shake && phase === 'question') inputRef.current?.focus()
  }, [shake, phase])

  const report = () => {
    if (!rejected) return
    update((d) => {
      d.reports.push({ qid: q.id, text: rejected, kind: 'missing', at: Date.now() })
    })
    void flushPending()
    setReported(true)
  }

  const label = mode === 'daily' ? `DEN #${day}` : mode === 'archive' ? `ARCHIV · DEN #${day}` : 'NEKONEČNÝ REŽIM'
  const roundsDone = record?.rounds ?? []

  // --- úvod ---
  if (phase === 'intro' || phase === 'countdown') {
    return (
      <div className="play-intro">
        <Logo />
        <div className="intro-box">
          <div className="kicker">{label}</div>
          <p className="lead">{mode === 'unlimited' ? 'Sestup za sestupem · vzácnější odpovědi tě stáhnou hlouběji' : '7 otázek z IT · 25 sekund na každou · vzácnější odpovědi klesají hlouběji'}</p>
        </div>
        {!isOnline() ? (
          <p className="muted">Hra potřebuje připojení k serveru a tahle verze ho nemá nastavené.</p>
        ) : phase === 'intro' ? (
          <button type="button" className="btn-primary big" onClick={begin}>
            {roundIdx > 0 ? `▼ POKRAČOVAT (${roundIdx + 1}/${ROUNDS}) ▼` : '▼ SPUSTIT SESTUP ▼'}
          </button>
        ) : (
          <div className="countdown-pill">
            kompiluji · hodiny startují za <b>{count}</b>
          </div>
        )}
        {mode === 'archive' && <p className="muted small">Archivní den se nepočítá do série.</p>}
      </div>
    )
  }

  const frac = remaining / ROUND_MS
  const secs = Math.ceil(remaining / 1000)
  const t = reveal ? TIERS[reveal.tier] : null

  return (
    <div className="play">
      <div className="hud">
        <div className="hud-box">
          <small>VRSTVA</small>
          <b>{layerAt(points).name}</b>
        </div>
        <div className="hud-progress" aria-label={`Otázka ${roundIdx + 1} z ${ROUNDS}`}>
          <div className="squares">
            {Array.from({ length: ROUNDS }, (_, i) => {
              const r = roundsDone[i]
              const cls = r ? 'done' : i === roundIdx ? 'now' : ''
              return <span key={i} className={'sq ' + cls} style={r ? { background: TIERS[r.tier].color } : undefined} />
            })}
          </div>
          <small>
            OTÁZKA {roundIdx + 1} Z {ROUNDS}
          </small>
        </div>
        <div className="hud-box right">
          <small>SKÓRE</small>
          <b className="score">{phase === 'dropping' && reveal ? points - reveal.tier : points}</b>
        </div>
      </div>

      <div className={'tier-lines' + (phase === 'sinking' || phase === 'reveal' ? ' away' : '')} aria-hidden="true">
        {LINE_TIERS.map((tl) => (
          <div key={tl} className={'tier-line' + (reveal && reveal.tier >= tl ? ' passed' : '')} style={{ top: LINE_TOP[tl] + '%' }}>
            <span style={{ color: TIERS[tl].color }}>
              {TIERS[tl].name.toUpperCase()} · {tl}
            </span>
          </div>
        ))}
      </div>

      <section className="q-card">
        <div className="q-kicker">
          OTÁZKA {roundIdx + 1} Z {ROUNDS}
        </div>
        <h1 className="q-text">{q.q}</h1>
        <div className="q-hint">▼ vzácnější odpovědi klesají hlouběji ▼</div>
      </section>

      {(phase === 'dropping' || phase === 'sinking') && reveal && dropTo !== null && (
        <div
          className={'drop-chip' + (reveal.tier ? '' : ' miss') + (phase === 'sinking' ? ' gone' : '')}
          style={{ '--to': dropTo + '%', '--dur': 300 + LINE_TIERS.filter((x) => x <= reveal.tier).length * 190 + 'ms' } as React.CSSProperties}
        >
          {reveal.tier ? `„${reveal.input}“ ▼` : reveal.earlier ? 'UŽ ODEHRÁNO' : 'TIMEOUT'}
        </div>
      )}

      {phase === 'reveal' && reveal && t && (
        <section className="reveal" role="status">
          <div className="reveal-tier" style={{ color: t.color }}>
            {t.long.toUpperCase()}
          </div>
          {reveal.canonical ? (
            <div className="reveal-answer">
              „{reveal.canonical}“
              {reveal.fuzzy && <small> (uznáno z „{reveal.input}“)</small>}
            </div>
          ) : (
            <div className="reveal-answer muted">žádná uznaná odpověď</div>
          )}
          <div className="reveal-pts">
            <span style={{ color: t.color }}>+{reveal.tier} b</span>
            {reveal.newLayer !== reveal.prevLayer ? (
              <span> · nová vrstva: {reveal.newLayer}</span>
            ) : (
              <span> · vrstva {reveal.newLayer}</span>
            )}
          </div>
          {reveal.canonical && <div className="reveal-share">totéž napsalo ~{formatShare(reveal.share)} hráčů{reveal.real ? '' : ' (odhad)'}</div>}
          <p className="reveal-flavor">
            {reveal.earlier ? 'Tuhle otázku už jsi dnes otevřel(a) dřív, nejspíš na jiném zařízení. Platí výsledek odtamtud.' : reveal.flavor}
          </p>
          {isNewbie && reveal.tier > 0 && <p className="hint">Čím méně lidí napíše totéž, tím hlouběji klesneš.</p>}
          <button type="button" className="btn-primary" onClick={descend} autoFocus>
            {roundIdx + 1 >= ROUNDS ? 'VÝSLEDKY ▼' : 'HLOUBĚJI ▼'}
          </button>
        </section>
      )}

      {phase === 'question' && (
        <div className="answer-dock">
          {rejected && (
            <div className="reject" key={shake}>
              <span>
                „{rejected}“ — {pick(MISS_FLAVOR_REJECT, rejected)}
              </span>
              {reported ? (
                <small className="ok">Díky, mrkneme na to.</small>
              ) : (
                <button type="button" className="link" onClick={report}>
                  chybí ve slovníku? nahlásit
                </button>
              )}
              {isNewbie && tries === 1 && (
                <small className="hint">Hledáme vzácné, ale správné odpovědi. U „Napiš programovací jazyk“ je Python za 10 b, Prolog za 85 b.</small>
              )}
            </div>
          )}
          {netError && <div className="reject net-error">{netError}</div>}
          <form className={'answer-form' + (rejected ? ' shake' : '') + (checking ? ' checking' : '')} key={'f' + shake} onSubmit={submit}>
            <div className={'timer' + (secs <= 5 ? ' urgent' : '')} aria-label={`Zbývá ${secs} sekund`}>
              <svg viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="19" className="timer-bg" />
                <circle cx="22" cy="22" r="19" className="timer-fg" strokeDasharray={119.4} strokeDashoffset={119.4 * (1 - frac)} />
              </svg>
              <span>{secs}</span>
            </div>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="napiš jednu odpověď…"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={60}
              aria-label="Tvoje odpověď"
            />
            <button type="submit" className="btn-push" disabled={checking}>
              {checking ? '…' : 'PUSH ↵'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
