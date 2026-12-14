import { useEffect, useState } from 'react'
import type { SetScene } from '../App'
import { dayNumber, formatDay } from '../game/daily'
import { fetchLeaderboard, isOnline, setNickname, startOnline, useOnline, type Board } from '../game/online'
import { Logo } from './ui'

type Scope = 'day' | 'month'

export default function Leaderboard({ setScene }: { setScene: SetScene }) {
  useEffect(() => setScene({ depth: 170, anchor: 0.45, probeX: 0.86 }), [setScene])
  const net = useOnline()
  const today = dayNumber()
  const [scope, setScope] = useState<Scope>('day')
  const [board, setBoard] = useState<Board | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!isOnline()) return
    let live = true
    setBoard(null)
    setErr(null)
    void startOnline()
      .then(() => fetchLeaderboard(scope, today))
      .then((b) => live && setBoard(b))
      .catch(() => live && setErr('Žebříček se nepodařilo načíst.'))
    return () => {
      live = false
    }
  }, [scope, today, net.nickname])

  const month = new Date().toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' })

  return (
    <div className="page board">
      <header className="page-head">
        <Logo small />
        <h1>ŽEBŘÍČEK</h1>
        <p className="muted">{scope === 'day' ? `Den #${today} · ${formatDay(today)}` : `Součet za ${month}`}</p>
      </header>

      {!isOnline() ? (
        <section className="panel">
          <p>Žebříček potřebuje server a tahle verze hry běží offline.</p>
        </section>
      ) : (
        <>
          <div className="tabs" role="tablist">
            {(['day', 'month'] as Scope[]).map((s) => (
              <button key={s} type="button" role="tab" aria-selected={scope === s} className={scope === s ? 'on' : ''} onClick={() => setScope(s)}>
                {s === 'day' ? 'Dnes' : 'Tento měsíc'}
              </button>
            ))}
          </div>

          {net.session && !net.nickname && <NicknameForm />}

          <section className="panel">
            {err && <p className="muted">{err}</p>}
            {!board && !err && <p className="muted">Načítám…</p>}
            {board && board.top.length === 0 && <p className="muted">Zatím tu nikdo není. Buď první.</p>}
            {board && board.top.length > 0 && (
              <ol className="board-list">
                {board.top.map((r) => (
                  <li key={r.rank + r.nickname} className={r.me ? 'me' : ''}>
                    <span className="board-rank">{r.rank}.</span>
                    <span className="board-name">{r.nickname}</span>
                    {scope === 'month' && <span className="board-days">{r.days} d</span>}
                    <span className="board-score">{r.score}</span>
                  </li>
                ))}
              </ol>
            )}
            {board?.me && !board.top.some((r) => r.me) && (
              <p className="board-me">
                Ty: <b>{board.me.rank}.</b> místo z {board.players} · {board.me.score} b
              </p>
            )}
            {board && !board.me && <p className="muted">{scope === 'day' ? 'Dnešní ponor ještě nemáš odehraný.' : 'Tento měsíc ještě nemáš odehraný žádný den.'}</p>}
          </section>
        </>
      )}
    </div>
  )
}

export function NicknameForm({ compact = false }: { compact?: boolean }) {
  const net = useOnline()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(net.nickname ?? '')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cls = compact ? 'nick-form compact' : 'panel nick-form'

  if (net.nickname && !editing) {
    return (
      <div className={cls}>
        <span className="nick-label">Uživatelské jméno</span>
        <b className="nick-current">{net.nickname}</b>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setValue(net.nickname ?? '')
            setMsg(null)
            setEditing(true)
          }}
        >
          ZMĚNIT UŽIVATELSKÉ JMÉNO
        </button>
        {msg && <small className="muted">{msg}</small>}
      </div>
    )
  }

  return (
    <form
      className={cls}
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setMsg(null)
        try {
          await setNickname(value)
          setMsg('Uloženo')
          setEditing(false)
        } catch (x) {
          setMsg((x as Error).message)
        } finally {
          setBusy(false)
        }
      }}
    >
      <label htmlFor="nick">{net.nickname ? 'Nové uživatelské jméno' : 'Vyber si uživatelské jméno, ať tě v žebříčku poznají'}</label>
      <div className="suggest-row">
        <input id="nick" value={value} onChange={(e) => setValue(e.target.value)} maxLength={20} placeholder="třeba root_kuba" autoComplete="nickname" autoFocus={editing} />
        <button type="submit" className="btn-primary" disabled={busy || value.trim().length < 2}>
          ULOŽIT
        </button>
      </div>
      {editing && (
        <button type="button" className="link" onClick={() => setEditing(false)}>
          zrušit
        </button>
      )}
      {msg && <small className="muted">{msg}</small>}
    </form>
  )
}
