import { useState } from 'react'
import { deleteAccount, isOnline, linkEmail, signInEmail, signOut, useOnline } from '../game/online'
import { NicknameForm } from './Leaderboard'

/** Sekce „Účet“ v profilu: přezdívka, připojení e-mailu, přihlášení na jiném zařízení. */
export default function Account() {
  const net = useOnline()
  const [email, setEmail] = useState('')
  const [mode, setMode] = useState<'link' | 'login'>('link')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!isOnline()) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      if (mode === 'link') await linkEmail(email.trim())
      else await signInEmail(email.trim())
      setMsg(`Poslali jsme ti odkaz na ${email.trim()}. Otevři ho v tomhle prohlížeči.`)
    } catch (x) {
      const m = (x as Error).message
      setMsg(/rate|limit/i.test(m) ? 'Moc pokusů najednou, zkus to za chvíli.' : /not found|signups/i.test(m) ? 'Účet s tímhle e-mailem neexistuje.' : m)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel account">
      <h2>ÚČET</h2>
      {net.session && <NicknameForm compact />}

      {net.session && !net.anonymous ? (
        <div className="account-row">
          <p>
            Přihlášen jako <b>{net.email}</b>. Postup se zálohuje a funguje na všech tvých zařízeních.
          </p>
          <button type="button" className="btn-secondary" onClick={() => void signOut()}>
            Odhlásit
          </button>
        </div>
      ) : (
        <form className="suggest" onSubmit={submit}>
          <p className="muted">
            {mode === 'link'
              ? 'Hraješ anonymně, postup je jen v tomhle prohlížeči. Připoj e-mail a přeneseš ho na jiné zařízení.'
              : 'Přihlas se účtem z jiného zařízení. Postup se sloučí s tím, co máš tady.'}
          </p>
          <label htmlFor="email">E-mail</label>
          <div className="suggest-row">
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="ty@example.cz" />
            <button type="submit" className="btn-primary" disabled={busy || !email.includes('@')}>
              {mode === 'link' ? 'PŘIPOJIT' : 'POSLAT ODKAZ'}
            </button>
          </div>
          <small className="muted">
            Odesláním souhlasíš se <a href="#/soukromi">zásadami ochrany soukromí</a>. Pod 15 let jen se souhlasem rodiče.
          </small>
          <button type="button" className="link" onClick={() => (setMode(mode === 'link' ? 'login' : 'link'), setMsg(null))}>
            {mode === 'link' ? 'Už máš účet? Přihlásit se' : 'Zpět na připojení e-mailu'}
          </button>
        </form>
      )}
      {msg && <p className="muted">{msg}</p>}
      {net.session && <small className="muted account-id">ID hráče: {net.session.user.id}</small>}
      {net.session && !net.admin && (
        <div className="account-delete">
          {confirmDelete ? (
            <>
              <p>
                Opravdu? Smaže se účet, přezdívka, výsledky, série, hlášení, záloha i e-mail, na serveru i v tomhle prohlížeči. Vrátit to
                nejde.
              </p>
              <div className="admin-actions">
                <button
                  type="button"
                  className="btn-secondary danger"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true)
                    try {
                      await deleteAccount()
                    } catch (x) {
                      setMsg((x as Error).message)
                      setBusy(false)
                    }
                  }}
                >
                  {busy ? '…' : 'ANO, SMAZAT VŠECHNO'}
                </button>
                <button type="button" className="link" onClick={() => setConfirmDelete(false)}>
                  zrušit
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="link" onClick={() => setConfirmDelete(true)}>
              Smazat účet a data
            </button>
          )}
          <a className="link" href="#/soukromi">
            Soukromí a podmínky
          </a>
        </div>
      )}
    </section>
  )
}
