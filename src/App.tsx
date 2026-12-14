import { useEffect, useState } from 'react'
import Scene from './components/Scene'
import TopBar from './components/TopBar'
import Home from './components/Home'
import Play from './components/Play'
import Results from './components/Results'
import Archive from './components/Archive'
import Profile from './components/Profile'
import Wrapped from './components/Wrapped'
import Soon from './components/Soon'
import Leaderboard from './components/Leaderboard'
import Admin from './components/Admin'
import Privacy from './components/Privacy'
import { startOnline } from './game/online'
import { dayNumber, questionsForDay } from './game/daily'
import { QUESTIONS } from './data/questions'
import { unlimitedPath } from './nav'
import { setMusic, sfx } from './game/sound'
import { useStore } from './game/storage'

export interface SceneState {
  depth: number
  anchor?: number
  probeX?: number
  scroll?: boolean
}

export type SetScene = (s: SceneState) => void

function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash.replace(/^#\/?/, ''))
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash.replace(/^#\/?/, ''))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

function NewUnlimited({ today }: { today: number }) {
  useEffect(() => {
    window.location.replace('#/' + unlimitedPath(today))
  }, [today])
  return null
}

export default function App() {
  const store = useStore()
  const hash = useHash()
  const [scene, setScene] = useState<SceneState>({ depth: 0, anchor: 0.42 })
  const today = dayNumber()

  useEffect(() => {
    void startOnline()
  }, [])

  useEffect(() => {
    const unlock = () => {
      sfx.unlock()
      if (store.settings.music) setMusic(true)
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [store.settings.music])

  const [route, arg] = hash.split('/')
  let screen: React.ReactNode
  switch (route) {
    case 'hra':
      screen = <Play key={'d' + today} mode="daily" day={today} questions={questionsForDay(today)} setScene={setScene} />
      break
    case 'archiv': {
      const d = Number(arg)
      screen =
        d >= 1 && d < today ? (
          <Play key={'a' + d} mode="archive" day={d} questions={questionsForDay(d)} setScene={setScene} />
        ) : (
          <Archive setScene={setScene} />
        )
      break
    }
    case 'nekonecno': {
      const qs = (arg ?? '')
        .split('~')
        .map((id) => QUESTIONS.find((q) => q.id === id))
        .filter((q): q is NonNullable<typeof q> => !!q)
      screen = qs.length ? (
        <Play key={'u' + arg} mode="unlimited" day={0} questions={qs} setScene={setScene} />
      ) : (
        <NewUnlimited today={today} />
      )
      break
    }
    case 'vysledky':
      screen = <Results key={arg} id={arg} setScene={setScene} />
      break
    case 'profil':
      screen = <Profile setScene={setScene} />
      break
    case 'wrapped':
      screen = <Wrapped key={arg ?? 'now'} month={arg} setScene={setScene} />
      break
    case 'zebricek':
      screen = <Leaderboard setScene={setScene} />
      break
    case 'admin':
      screen = <Admin setScene={setScene} />
      break
    case 'soukromi':
      screen = <Privacy setScene={setScene} section={arg} />
      break
    case 'pripravujeme':
      screen = <Soon setScene={setScene} />
      break
    default:
      screen = <Home setScene={setScene} />
  }

  return (
    <>
      <Scene depth={scene.depth} anchor={scene.anchor} probeX={scene.probeX} scroll={scene.scroll} avatar={store.settings.avatar} reduceMotion={store.settings.reduceMotion} />
      <TopBar />
      <main className="screen">{screen}</main>
      <div className="app-version" aria-hidden="true">{__APP_VERSION__}</div>
    </>
  )
}
