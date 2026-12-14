import { useCallback, useEffect, useState } from 'react'
import type { SetScene } from '../App'
import { QUESTIONS, type QuestionDef } from '../data/questions'
import { TIERS } from '../data/world'
import { formatDay } from '../game/daily'
import {
  adminAddAnswer,
  adminAdditions,
  adminData,
  adminQuestionStats,
  adminResolve,
  loadAnswers,
  useOnline,
  type QuestionStat,
} from '../game/online'
import { Logo } from './ui'

type Data = NonNullable<Awaited<ReturnType<typeof adminData>>>

const byId = new Map(QUESTIONS.map((q) => [q.id, q]))
const ANSWER_TIERS = [10, 15, 30, 60, 85, 100] as const
const pct = (x: number) => (x * 100).toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) + ' %'

/** Formulář „přidat do slovníku“: nová odpověď v úrovni, nebo alias k existující. */
function AddForm({ q, initial, reportIds, onDone }: { q: QuestionDef; initial: string; reportIds: number[]; onDone: () => void }) {
  const net = useOnline()
  const [text, setText] = useState(initial)
  const [mode, setMode] = useState<'new' | 'alias'>('new')
  const [tier, setTier] = useState<number>(85)
  const [aliasOf, setAliasOf] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const list = net.answers[q.id]

  useEffect(() => loadAnswers([q.id]), [q.id])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await adminAddAnswer(q, text, tier, mode === 'alias' ? aliasOf : null, reportIds)
      onDone()
    } catch (x) {
      setErr((x as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="admin-add" onSubmit={submit}>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={80} aria-label="Odpověď" />
      <select value={mode} onChange={(e) => setMode(e.target.value as 'new' | 'alias')} aria-label="Druh">
        <option value="new">nová odpověď</option>
        <option value="alias">jiný zápis odpovědi…</option>
      </select>
      {mode === 'new' ? (
        <select value={tier} onChange={(e) => setTier(Number(e.target.value))} aria-label="Úroveň">
          {ANSWER_TIERS.map((t) => (
            <option key={t} value={t}>
              {TIERS[t].name} · {t}
            </option>
          ))}
        </select>
      ) : (
        <select value={aliasOf} onChange={(e) => setAliasOf(e.target.value)} aria-label="Odpověď">
          <option value="">{list ? 'vyber odpověď' : 'načítám…'}</option>
          {list?.map((a) => (
            <option key={a.canonical} value={a.canonical}>
              {a.canonical} ({a.tier})
            </option>
          ))}
        </select>
      )}
      <button type="submit" className="btn-secondary" disabled={busy || !text.trim() || (mode === 'alias' && !aliasOf)}>
        {busy ? '…' : 'Přidat do slovníku'}
      </button>
      {err && <p className="muted admin-err">{err}</p>}
    </form>
  )
}

function Quality({ stat, onAdded }: { stat: QuestionStat; onAdded: () => void }) {
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const q = byId.get(stat.qid)
  const share = (n: number) => n / Math.max(stat.plays, 1)
  // Moc snadné „vzácné“ odpovědi a moc vzácné „časté“ – kandidáti na jinou úroveň.
  const warn = stat.top.filter((a) => stat.plays >= 10 && ((a.t ?? 0) >= 85 ? share(a.n) > 0.05 : a.t === 10 && share(a.n) < 0.01))

  return (
    <li className="admin-quality">
      <button type="button" className="admin-quality-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          {stat.question ?? stat.qid}
          <small>
            {stat.plays}× hráno · bez odpovědi {pct(share(stat.missed))}
            {warn.length > 0 && ` · ${warn.length}× podezřelá úroveň`}
          </small>
        </span>
        <span className="muted">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="admin-quality-body">
          <p className="muted">
            Úrovně:{' '}
            {Object.entries(stat.tiers)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([t, n]) => `${t === '0' ? 'nic' : t} ${n}×`)
              .join(' · ')}
          </p>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Odpověď</th>
                <th>Úroveň</th>
                <th>Skutečně</th>
                <th>Odhad</th>
              </tr>
            </thead>
            <tbody>
              {stat.top.map((a) => (
                <tr key={a.c} className={warn.includes(a) ? 'warn' : undefined}>
                  <td>{a.c}</td>
                  <td>{a.t ?? '?'}</td>
                  <td>{pct(share(a.n))}</td>
                  <td>{a.e != null ? pct(a.e) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {stat.misses.length > 0 && (
            <>
              <p className="muted">Netrefené vstupy (normalizované):</p>
              <ul className="admin-list">
                {stat.misses.map((m) => (
                  <li key={m.k}>
                    <div>
                      <b>{m.k}</b> <span className="muted">×{m.n}</span>
                    </div>
                    {q && (
                      <button type="button" className="btn-secondary" onClick={() => setAdding(adding === m.k ? null : m.k)}>
                        Přidat…
                      </button>
                    )}
                    {q && adding === m.k && (
                      <AddForm q={q} initial={m.k} reportIds={[]} onDone={() => (setAdding(null), onAdded())} />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </li>
  )
}

export default function Admin({ setScene }: { setScene: SetScene }) {
  useEffect(() => setScene({ depth: 410, anchor: 0.45, probeX: 0.86 }), [setScene])
  const net = useOnline()
  const [data, setData] = useState<Data | null>(null)
  const [stats, setStats] = useState<QuestionStat[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | null>(null)

  const load = useCallback(() => {
    adminData()
      .then((d) => setData(d))
      .catch((e) => setErr((e as Error).message))
    adminQuestionStats()
      .then(setStats)
      .catch((e) => setErr((e as Error).message))
  }, [])
  useEffect(() => {
    if (net.admin) load()
  }, [net.admin, load])

  const resolve = async (table: 'reports' | 'suggestions', ids: number[], status: string) => {
    try {
      await adminResolve(table, ids, status)
      load()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  const download = async () => {
    try {
      const list = await adminAdditions()
      const url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2) + '\n'], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'additions.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  if (!net.ready) return <div className="page"><p className="muted">Načítám…</p></div>
  if (!net.admin)
    return (
      <div className="page">
        <section className="panel">
          <p>Sem mají přístup jen admini.</p>
        </section>
      </div>
    )

  return (
    <div className="page admin">
      <header className="page-head">
        <Logo small />
        <h1>ADMIN</h1>
      </header>
      {err && <p className="muted">{err}</p>}

      <section className="panel">
        <h2>
          NAHLÁŠENÉ ODPOVĚDI <small>{data?.reports.length ?? 0}</small>
        </h2>
        <p className="muted">
          Přidaná odpověď platí hned. Aby ji další seed nesmazal, stáhni přírůstky, ulož je jako additions.json do datového
          repozitáře a spusť npm run data:sync.
        </p>
        <button type="button" className="btn-secondary" onClick={download}>
          Stáhnout přírůstky
        </button>
        <ul className="admin-list">
          {data?.reports.map((r) => {
            const id = r.qid + r.input + r.kind
            const q = byId.get(r.qid)
            return (
              <li key={id} className="admin-report">
                <div>
                  <b>„{r.input}“</b> <span className="muted">×{r.count}</span>
                  <small>{r.question ?? r.qid}</small>
                </div>
                <div className="admin-actions">
                  {q && (
                    <button type="button" className="btn-secondary" onClick={() => setAdding(adding === id ? null : id)}>
                      Přidat…
                    </button>
                  )}
                  <button type="button" className="btn-secondary" onClick={() => resolve('reports', r.ids, 'rejected')}>
                    Zamítnout
                  </button>
                </div>
                {q && adding === id && (
                  <AddForm q={q} initial={r.input} reportIds={r.ids} onDone={() => (setAdding(null), load())} />
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="panel">
        <h2>
          KVALITA OTÁZEK <small>{stats?.length ?? 0}</small>
        </h2>
        <p className="muted">
          Seřazeno podle podílu kol bez odpovědi. Podezřelá úroveň: odpověď za 85/100 bodů, kterou dalo přes 5 % hráčů, nebo za 10
          bodů pod 1 % (od 10 odehrání).
        </p>
        <ul className="admin-list">
          {stats?.map((s) => <Quality key={s.qid} stat={s} onAdded={load} />)}
        </ul>
      </section>

      <section className="panel">
        <h2>
          NÁVRHY OTÁZEK <small>{data?.suggestions.length ?? 0}</small>
        </h2>
        <ul className="admin-list">
          {data?.suggestions.map((x) => (
            <li key={x.id}>
              <div>
                {x.text}
                <small>{new Date(x.created_at).toLocaleString('cs-CZ')}</small>
              </div>
              <div className="admin-actions">
                <button type="button" className="btn-secondary" onClick={() => resolve('suggestions', [x.id], 'accepted')}>
                  Beru
                </button>
                <button type="button" className="btn-secondary" onClick={() => resolve('suggestions', [x.id], 'rejected')}>
                  Zamítnout
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>HODNOCENÍ DNŮ</h2>
        <ul className="admin-list">
          {data?.ratings.map((r) => (
            <li key={r.day}>
              <div>
                Den #{r.day} <small>{formatDay(r.day)}</small>
              </div>
              <b>
                {String(r.avg).replace('.', ',')} <span className="muted">· {r.count}×</span>
              </b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
