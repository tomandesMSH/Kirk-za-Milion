import { useEffect, useRef, useState, type ReactNode } from 'react'
import { QUESTIONS, QUESTION_SET } from '../data/questions'
import { ROUNDS } from '../game/daily'

type Check = 'checking' | 'current' | 'reloading' | 'error'
type Pop = 'ver' | 'count' | 'hash' | 'set'

const info = __APP_INFO__
const short = (h: string) => h.slice(0, 7)
const commitsUrl = `${info.repo}/commits/main`

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

/** Kontrola, jestli na webu není novější build. Při nové verzi stránku obnoví. */
function UpdateCheck() {
  const [check, setCheck] = useState<Check>('checking')
  useEffect(() => {
    let alive = true
    fetch('/version.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((v: { commit?: string }) => {
        if (!alive) return
        if (v.commit && v.commit !== info.commit) {
          setCheck('reloading')
          setTimeout(() => location.reload(), 800)
        } else setCheck('current')
      })
      .catch(() => alive && setCheck('error'))
    return () => {
      alive = false
    }
  }, [])
  return (
    <p className="app-meta-status">
      {check === 'checking'
        ? 'hledám aktualizace…'
        : check === 'reloading'
          ? 'našel jsem novou verzi, načítám…'
          : check === 'current'
            ? 'vše je aktuální.'
            : 'aktualizace se nepodařilo zjistit.'}
    </p>
  )
}

/** Verze buildu a sada otázek v pravém dolním rohu. Každá část je tlačítko s vlastním oknem. */
export default function VersionInfo() {
  const [open, setOpen] = useState<Pop | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const toggle = (p: Pop) => setOpen(open === p ? null : p)
  const part = (p: Pop, label: string) => (
    <button type="button" className={'app-part' + (open === p ? ' on' : '')} onClick={() => toggle(p)} aria-expanded={open === p}>
      {label}
    </button>
  )
  const n = QUESTIONS.length
  const days = Math.round(n / ROUNDS)

  return (
    <div className="app-meta" ref={box}>
      {open && (
        <div className="app-meta-pop" role="dialog">
          {open === 'ver' && (
            <>
              <p>
                <b>ver {info.version}</b> · co je nového:
              </p>
              <ul>
                {info.recent.slice(0, 5).map((c) => (
                  <li key={c.hash}>{c.subject}</li>
                ))}
              </ul>
              <p className="app-meta-status">
                Pro changelog otevři <Ext href={commitsUrl}>commity na GitHubu</Ext>.
              </p>
            </>
          )}
          {open === 'count' && (
            <>
              <p>
                <b>{info.count}. aktualizace</b> hry.
              </p>
              <p className="app-meta-status">
                Všechny najdeš v <Ext href={commitsUrl}>commitech na GitHubu</Ext>.
              </p>
            </>
          )}
          {open === 'hash' && (
            <>
              <p>
                <b>{info.subject || 'Poslední commit'}</b>
              </p>
              <p className="app-meta-hash">{info.commit}</p>
              <p className="app-meta-status">
                <Ext href={`${info.repo}/commit/${info.commit}`}>Otevřít commit na GitHubu</Ext>
              </p>
            </>
          )}
          {open === 'set' && (
            <>
              <p>
                Obsahuje <b>{n}</b> otázek. Každý den se hraje {ROUNDS}, takže konkrétní otázka padne s šancí 1 : {days}, zhruba jednou
                za {days} dní. Opakovat se začnou, až se projdou všechny.
              </p>
              <UpdateCheck />
            </>
          )}
        </div>
      )}
      <div className="app-version">
        {part('ver', `ver ${info.version}`)} ({part('count', `commit${info.count}`)}: {part('hash', short(info.commit))})
      </div>
      <button type="button" className={'app-version app-set' + (open === 'set' ? ' on' : '')} onClick={() => toggle('set')} aria-expanded={open === 'set'}>
        volume{QUESTION_SET.volume}: {QUESTION_SET.hash}
      </button>
    </div>
  )
}
