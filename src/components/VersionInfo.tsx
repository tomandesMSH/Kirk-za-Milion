import { useEffect, useRef, useState } from 'react'
import { QUESTIONS, QUESTION_SET } from '../data/questions'
import { ROUNDS } from '../game/daily'

type Check = 'checking' | 'current' | 'reloading' | 'error'

/** Verze buildu a sada otázek v pravém dolním rohu. Klik na sadu ukáže detail a zkontroluje aktualizace. */
export default function VersionInfo() {
  const [open, setOpen] = useState(false)
  const [check, setCheck] = useState<Check>('checking')
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    let alive = true
    setCheck('checking')
    fetch('/version.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((v: { commit?: string }) => {
        if (!alive) return
        if (v.commit && v.commit !== __APP_COMMIT__) {
          setCheck('reloading')
          setTimeout(() => location.reload(), 800)
        } else setCheck('current')
      })
      .catch(() => alive && setCheck('error'))
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      alive = false
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const n = QUESTIONS.length
  const days = Math.round(n / ROUNDS)

  return (
    <div className="app-meta" ref={box}>
      {open && (
        <div className="app-meta-pop" role="dialog" aria-label="Sada otázek">
          <p>
            Obsahuje <b>{n}</b> otázek. Každý den se hraje {ROUNDS}, takže konkrétní otázka padne s šancí 1 : {days}, zhruba jednou za{' '}
            {days} dní. Opakovat se začnou, až se projdou všechny.
          </p>
          <p className="app-meta-status">
            {check === 'checking'
              ? 'hledám aktualizace…'
              : check === 'reloading'
                ? 'našel jsem novou verzi, načítám…'
                : check === 'current'
                  ? 'vše je aktuální.'
                  : 'aktualizace se nepodařilo zjistit.'}
          </p>
        </div>
      )}
      <div className="app-version" aria-hidden="true">
        {__APP_VERSION__}
      </div>
      <button type="button" className="app-version app-set" onClick={() => setOpen(!open)} aria-expanded={open}>
        volume{QUESTION_SET.volume}: {QUESTION_SET.hash}
      </button>
    </div>
  )
}
