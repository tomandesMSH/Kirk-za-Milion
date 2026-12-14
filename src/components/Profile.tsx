import { useEffect } from 'react'
import type { SetScene } from '../App'
import { AVATARS, CREATURES } from '../data/collect'
import { QUESTIONS } from '../data/questions'
import { dayNumber } from '../game/daily'
import { badges, logbook, playerType, topicStats } from '../game/profile'
import { setMusic } from '../game/sound'
import { currentStreak, update, useStore } from '../game/storage'
import { go } from '../nav'
import { ConfirmButton, Logo, SpriteView } from './ui'
import Account from './Account'
import { useOnline } from '../game/online'

const qById = new Map(QUESTIONS.map((q) => [q.id, q]))

export default function Profile({ setScene }: { setScene: SetScene }) {
  const s = useStore()
  const net = useOnline()
  useEffect(() => setScene({ depth: 300, anchor: 0.45, probeX: 0.86 }), [setScene])
  const lb = logbook(s)
  const type = playerType(s)
  const bs = badges(s)
  const topics = topicStats(s)
  const streak = currentStreak(s, dayNumber())

  return (
    <div className="page profile">
      <header className="page-head">
        <Logo small />
        <h1>MŮJ PROFIL</h1>
      </header>

      <section className="panel">
        <h2>DENÍK</h2>
        <div className="stat-grid">
          <div>
            <b>{streak}</b>
            <small>série</small>
          </div>
          <div>
            <b>{lb.bestStreak}</b>
            <small>nejdelší série</small>
          </div>
          <div>
            <b>{lb.played}</b>
            <small>denních ponorů</small>
          </div>
          <div>
            <b>{lb.avg}</b>
            <small>průměr</small>
          </div>
          <div>
            <b>{lb.best}</b>
            <small>nejlepší</small>
          </div>
          <div>
            <b>{s.unlimitedCount}</b>
            <small>nekonečných her</small>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>TYP HRÁČE</h2>
        {type ? (
          <div className="ptype">
            <b>{type.name}</b>
            <p>{type.line}</p>
            <small className="muted">{type.why}</small>
          </div>
        ) : (
          <p className="muted">Ukáže se po 3 odehraných hrách (denní nebo archiv) za poslední 4 týdny.</p>
        )}
      </section>

      <section className="panel">
        <h2>
          SONDA <small>nové se odemykají sérií dní v řadě</small>
        </h2>
        <div className="avatar-grid">
          {AVATARS.map((a) => {
            const unlocked = lb.bestStreak >= a.streak
            const selected = s.settings.avatar === a.id
            return (
              <button
                type="button"
                key={a.id}
                className={'avatar' + (selected ? ' selected' : '') + (unlocked ? '' : ' locked')}
                disabled={!unlocked}
                onClick={() =>
                  update((d) => {
                    d.settings.avatar = a.id
                  })
                }
                title={unlocked ? a.line : `Odemkne se sérií ${a.streak} dní`}
              >
                <SpriteView sprite={a.sprite} scale={4} tint={unlocked ? undefined : '#2a3550'} />
                <b>{a.name}</b>
                <small>{unlocked ? (selected ? '✓ vybraná' : a.line) : `série ${a.streak} dní`}</small>
              </button>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2>
          SBÍRKA TVORŮ <small>{Object.keys(s.creatures).length} z {CREATURES.length}</small>
        </h2>
        <div className="creature-grid">
          {CREATURES.map((c) => {
            const has = !!s.creatures[c.id]
            return (
              <div key={c.id} className={'creature-card' + (has ? '' : ' locked')}>
                <SpriteView sprite={c.sprite} scale={4} tint={has ? undefined : '#2a3550'} />
                <b>{has ? c.name : '???'}</b>
                <small>{has ? c.line : c.how}</small>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2>ODZNAKY</h2>
        <ul className="badge-grid">
          {bs.map((b) => (
            <li key={b.id} className={b.earned ? 'earned' : ''}>
              <b>{b.earned ? '★' : '☆'} {b.name}</b>
              <small>{b.how}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>
          TVOJE VRSTVY <small>ve kterých tématech klesáš nejhlouběji</small>
        </h2>
        {topics.length === 0 ? (
          <p className="muted">Zatím žádná data. Dohraj první ponor.</p>
        ) : (
          <ul className="topic-bars">
            {topics.map((t) => (
              <li key={t.topic}>
                <span className="t-name">{t.name}</span>
                <span className="t-bar">
                  <i style={{ width: Math.min(100, t.avg) + '%' }} />
                </span>
                <span className="t-val">
                  {Math.round(t.avg)} b <small>· {t.rounds}×</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(s.reports.length > 0 || s.suggestions.length > 0) && (
        <section className="panel">
          <h2>
            TVOJE HLÁŠENÍ{' '}
            <small>
              {[...s.reports, ...s.suggestions].some((x) => !x.sent) ? 'něco ještě čeká na odeslání' : 'vše odesláno'}
            </small>
          </h2>
          <ul className="plain-list">
            {s.reports.map((r, i) => (
              <li key={'r' + i}>
                chybějící odpověď „{r.text}“ <small className="muted">· {qById.get(r.qid)?.q}{r.sent ? '' : ' · čeká'}</small>
              </li>
            ))}
            {s.suggestions.map((x, i) => (
              <li key={'s' + i}>
                návrh otázky: „{x.text}“{x.sent ? '' : <small className="muted"> · čeká</small>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Account />

      <section className="panel settings">
        <h2>NASTAVENÍ</h2>
        <label className="toggle">
          <input
            type="checkbox"
            checked={s.settings.sound}
            onChange={(e) =>
              update((d) => {
                d.settings.sound = e.target.checked
              })
            }
          />
          Zvukové efekty
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={s.settings.music}
            onChange={(e) => {
              const v = e.target.checked
              update((d) => {
                d.settings.music = v
              })
              setMusic(v)
            }}
          />
          Hudba serverovny
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={s.settings.reduceMotion}
            onChange={(e) =>
              update((d) => {
                d.settings.reduceMotion = e.target.checked
              })
            }
          />
          Méně pohybu na pozadí
        </label>
        <div className="btn-row">
          <button type="button" className="btn-secondary" onClick={() => go('wrapped')}>
            MĚSÍČNÍ WRAPPED
          </button>
          <ConfirmButton
            className="btn-danger"
            label="SMAZAT POSTUP"
            confirm="OPRAVDU SMAZAT? ŤUKNI ZNOVU"
            onConfirm={() => {
              localStorage.removeItem('kirk-za-milion-v1')
              window.location.hash = '#/'
              window.location.reload()
            }}
          />
        </div>
        <small className="muted">
          {net.session && !net.anonymous ? 'Postup se zálohuje k tvému účtu.' : 'Postup se ukládá jen v tomhle prohlížeči.'}
        </small>
      </section>
    </div>
  )
}
