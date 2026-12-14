import { useCallback, useEffect, useState } from 'react'
import type { SetScene } from '../App'
import { formatDay } from '../game/daily'
import { adminData, adminResolve, useOnline } from '../game/online'
import { Logo } from './ui'

type Data = NonNullable<Awaited<ReturnType<typeof adminData>>>

export default function Admin({ setScene }: { setScene: SetScene }) {
  useEffect(() => setScene({ depth: 410, anchor: 0.45, probeX: 0.86 }), [setScene])
  const net = useOnline()
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(() => {
    adminData()
      .then((d) => setData(d))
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
        <p className="muted">Uznání odpovědi znamená přidat ji do src/data/questions.ts a nahrát nový seed. Tady ji jen označíš.</p>
        <ul className="admin-list">
          {data?.reports.map((r) => (
            <li key={r.qid + r.input + r.kind}>
              <div>
                <b>„{r.input}“</b> <span className="muted">×{r.count}</span>
                <small>{r.question ?? r.qid}</small>
              </div>
              <div className="admin-actions">
                <button type="button" className="btn-secondary" onClick={() => resolve('reports', r.ids, 'added')}>
                  Přidáno
                </button>
                <button type="button" className="btn-secondary" onClick={() => resolve('reports', r.ids, 'rejected')}>
                  Zamítnout
                </button>
              </div>
            </li>
          ))}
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
