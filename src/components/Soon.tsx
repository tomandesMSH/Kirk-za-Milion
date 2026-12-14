import { useEffect } from 'react'
import type { SetScene } from '../App'
import { Logo } from './ui'

const PLANNED = [
  {
    name: 'Celostátní žebříček',
    text: 'Denní a týdenní pořadí celého Česka s přezdívkou. Jeden účet = jeden řádek, aby bylo pořadí férové.',
  },
  {
    name: 'Horký brambor',
    text: 'Multiplayer pro 2–16 hráčů. Posíláte si přehřátý server se skrytým časovačem, kdo nestihne napsat platnou odpověď, vypadává. Poslední online vyhrává.',
  },
  {
    name: 'Párty na TV',
    text: 'Hra běží na televizi nebo notebooku, kámoši se připojí mobilem přes QR kód. Stejná odpověď jako kámoš = merge konflikt, oba mají polovinu bodů.',
  },
]

export default function Soon({ setScene }: { setScene: SetScene }) {
  useEffect(() => setScene({ depth: 200, anchor: 0.45, probeX: 0.86 }), [setScene])
  return (
    <div className="page">
      <header className="page-head">
        <Logo small />
        <h1>PŘIPRAVUJEME</h1>
        <p className="muted">Tohle potřebuje server. Přijde, až bude mít hra backend.</p>
      </header>
      {PLANNED.map((p) => (
        <section key={p.name} className="panel">
          <h2>{p.name}</h2>
          <p>{p.text}</p>
        </section>
      ))}
    </div>
  )
}
