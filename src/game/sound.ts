// Syntetizované zvuky (Web Audio) – žádné externí soubory.

import { getState } from './storage'

let ctx: AudioContext | null = null
let master: GainNode | null = null

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
    master = ctx.createGain()
    master.gain.value = 0.5
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function on() {
  return getState().settings.sound
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; delay?: number; slide?: number } = {}) {
  const c = ac()
  if (!c || !master) return
  const t0 = c.currentTime + (opts.delay ?? 0)
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = opts.type ?? 'square'
  o.frequency.setValueAtTime(freq, t0)
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * opts.slide), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(opts.vol ?? 0.12, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g).connect(master)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

export const sfx = {
  /** Odemkne audio po prvním kliknutí (iOS). */
  unlock() {
    ac()
  },
  click() {
    if (on()) tone(660, 0.05, { vol: 0.05 })
  },
  start() {
    if (!on()) return
    ;[392, 523, 659].forEach((f, i) => tone(f, 0.12, { delay: i * 0.09, vol: 0.08 }))
  },
  tick(urgent: boolean) {
    if (on()) tone(urgent ? 1046 : 784, 0.04, { vol: urgent ? 0.07 : 0.04 })
  },
  reject() {
    if (!on()) return
    tone(180, 0.18, { type: 'sawtooth', vol: 0.08, slide: 0.6 })
  },
  passLine(i: number) {
    if (on()) tone(300 - i * 30, 0.06, { type: 'triangle', vol: 0.06 })
  },
  sink() {
    if (!on()) return
    tone(420, 0.5, { type: 'sine', vol: 0.12, slide: 0.35 })
  },
  tier(points: number) {
    if (!on()) return
    if (points === 0) {
      tone(220, 0.3, { type: 'triangle', vol: 0.08, slide: 0.5 })
      return
    }
    const steps = points >= 100 ? [523, 659, 784, 1046, 1318] : points >= 85 ? [523, 659, 784, 1046] : points >= 60 ? [523, 659, 784] : points >= 30 ? [523, 659] : [440]
    steps.forEach((f, i) => tone(f, 0.14, { delay: i * 0.08, vol: 0.07, type: points >= 85 ? 'square' : 'triangle' }))
  },
  unlockItem() {
    if (!on()) return
    ;[784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.1, { delay: i * 0.07, vol: 0.06 }))
  },
}

// --- ambientní hudba: tichý dron, který s hloubkou tmavne ---

let music: { osc: OscillatorNode[]; filter: BiquadFilterNode; gain: GainNode; timer: number } | null = null

export function setMusic(enabled: boolean) {
  const c = ac()
  if (!c || !master) return
  if (enabled && !music) {
    const gain = c.createGain()
    gain.gain.value = 0
    gain.gain.linearRampToValueAtTime(0.06, c.currentTime + 2)
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900
    filter.connect(gain).connect(master)
    const osc = [55, 82.4, 110.5].map((f, i) => {
      const o = c.createOscillator()
      o.type = i === 2 ? 'triangle' : 'sawtooth'
      o.frequency.value = f
      o.detune.value = i * 4
      o.connect(filter)
      o.start()
      return o
    })
    // Občasné „pípnutí“ jako vzdálený sonar serverovny.
    const notes = [220, 247, 294, 330, 392, 440]
    const timer = window.setInterval(() => {
      if (getState().settings.music) tone(notes[Math.floor(Math.random() * notes.length)], 0.6, { type: 'sine', vol: 0.025 })
    }, 2600)
    music = { osc, filter, gain, timer }
  } else if (!enabled && music) {
    const m = music
    music = null
    m.gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.6)
    window.clearInterval(m.timer)
    setTimeout(() => m.osc.forEach((o) => o.stop()), 700)
  }
}

/** 0 = povrch, 1 = dno. Hudba s hloubkou tmavne. */
export function setMusicDepth(f: number) {
  if (!music || !ctx) return
  music.filter.frequency.setTargetAtTime(900 - f * 700, ctx.currentTime, 0.8)
}
