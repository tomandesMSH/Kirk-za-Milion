import { useEffect, useState } from 'react'
import { go, unlimitedPath } from '../nav'
import { setMusic, sfx } from '../game/sound'
import { update, useStore } from '../game/storage'
import { useOnline } from '../game/online'

const LINKS: { label: string; path: () => string; hint?: string }[] = [
  { label: 'Denní ponor', path: () => '' },
  { label: '∞ Nekonečný režim', path: () => unlimitedPath() },
  { label: '⟲ Archiv', path: () => 'archiv' },
  { label: 'Můj profil', path: () => 'profil' },
  { label: 'Měsíční Wrapped', path: () => 'wrapped' },
  { label: 'Žebříček', path: () => 'zebricek' },
  { label: 'Připravujeme', path: () => 'pripravujeme', hint: 'horký brambor · párty na TV' },
]

export default function TopBar() {
  const s = useStore()
  const net = useOnline()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const close = () => setOpen(false)
    window.addEventListener('hashchange', close)
    return () => window.removeEventListener('hashchange', close)
  }, [])

  const toggleSound = () => {
    update((d) => {
      d.settings.sound = !d.settings.sound
    })
    sfx.click()
  }
  const toggleMusic = () => {
    const next = !s.settings.music
    update((d) => {
      d.settings.music = next
    })
    setMusic(next)
  }

  return (
    <>
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Menu" onClick={() => setOpen(true)}>
          ≡
        </button>
        <div className="topbar-right">
          <button type="button" className={'icon-btn' + (s.settings.sound ? '' : ' off')} onClick={toggleSound} aria-label={s.settings.sound ? 'Vypnout zvuky' : 'Zapnout zvuky'} title="Zvuky">
            {s.settings.sound ? '♪' : '×'}
          </button>
          <button type="button" className={'icon-btn' + (s.settings.music ? '' : ' off')} onClick={toggleMusic} aria-label={s.settings.music ? 'Vypnout hudbu' : 'Zapnout hudbu'} title="Hudba">
            ♫
          </button>
        </div>
      </div>
      {open && (
        <div className="drawer-backdrop" onClick={() => setOpen(false)}>
          <nav className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Hlavní menu">
            <div className="drawer-head">
              <span>MENU</span>
              <button type="button" className="icon-btn" aria-label="Zavřít menu" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            {LINKS.map((l) => (
              <button type="button" key={l.label} className="drawer-link" onClick={() => go(l.path())}>
                <span>{l.label}</span>
                {l.hint && <small>{l.hint}</small>}
              </button>
            ))}
            {net.admin && (
              <button type="button" className="drawer-link" onClick={() => go('admin')}>
                <span>Admin</span>
                <small>hlášení · návrhy · hodnocení</small>
              </button>
            )}
            <p className="drawer-foot">{net.session ? 'Statistiky jsou ze skutečných her. Dokud je hráčů málo, ukazujeme odhad.' : 'Offline. Statistiky ostatních hráčů jsou odhad.'}</p>
          </nav>
        </div>
      )}
    </>
  )
}
