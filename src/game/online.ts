// Spojení se serverem (Supabase). Odpovědi kontroluje server, bez něj se hrát nedá.
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import type { QuestionDef } from '../data/questions'
import { normalize, type Answer } from './match'
import { getState, subscribe, update, total, type GameRecord, type Mode, type State } from './storage'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const sb: SupabaseClient | null =
  URL && KEY ? createClient(URL, KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } }) : null

const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

// ---------------------------------------------------------------------------
// Cloudflare Turnstile (CAPTCHA pro přihlášení). Widget se ukáže jen tehdy,
// když Cloudflare chce interakci; jinak proběhne neviditelně.
// ---------------------------------------------------------------------------

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let tsScript: Promise<TurnstileApi> | null = null
function loadTurnstile(): Promise<TurnstileApi> {
  if (tsScript) return tsScript
  tsScript = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')))
    s.onerror = () => {
      tsScript = null
      reject(new Error('Turnstile se nenačetl'))
    }
    document.head.appendChild(s)
  })
  return tsScript
}

/** Jednorázový token pro Supabase Auth, nebo undefined, když Turnstile není nastavený. */
async function captchaToken(): Promise<string | undefined> {
  if (!TURNSTILE_KEY) return undefined
  const ts = await loadTurnstile()
  const box = document.createElement('div')
  box.className = 'captcha-box'
  document.body.appendChild(box)
  return new Promise((resolve, reject) => {
    let id = ''
    const done = (fn: () => void) => {
      fn()
      setTimeout(() => {
        try {
          ts.remove(id)
        } catch {
          /* už pryč */
        }
        box.remove()
      }, 0)
    }
    id = ts.render(box, {
      sitekey: TURNSTILE_KEY,
      appearance: 'interaction-only',
      language: 'cs',
      theme: 'dark',
      callback: (token: string) => done(() => resolve(token)),
      'error-callback': () => done(() => reject(new Error('Ověření Turnstile selhalo'))),
      'expired-callback': () => done(() => reject(new Error('Ověření Turnstile vypršelo'))),
    })
  })
}

async function signInAnon() {
  if (!sb) return null
  const res = await sb.auth.signInAnonymously({ options: { captchaToken: await captchaToken() } })
  if (res.error) console.warn('[online] anonymní přihlášení selhalo', res.error.message)
  return res.data.session
}

/** Od kolika hráčů věříme skutečným číslům místo odhadu. */
export const MIN_PLAYERS = 20

// ---------------------------------------------------------------------------
// Sdílený stav (session, profil, načtené statistiky)
// ---------------------------------------------------------------------------

export interface DayStats {
  players: number
  /** qid → kanonická odpověď (nebo '' = nic) → počet */
  counts: Map<string, Map<string, { count: number; tier: number }>>
  /** qid → kolik hráčů na otázku odpovídalo */
  totals: Map<string, number>
}

export interface Histogram {
  players: number
  bins: number[]
}

interface OnlineState {
  ready: boolean
  session: Session | null
  email: string | null
  anonymous: boolean
  nickname: string | null
  admin: boolean
  stats: Record<number, DayStats | null>
  histograms: Record<number, Histogram>
  /** Načtené slovníky (jen otázky, které už hráč smí vidět). */
  answers: Record<string, Answer[]>
}

let online: OnlineState = { ready: !sb, session: null, email: null, anonymous: true, nickname: null, admin: false, stats: {}, histograms: {}, answers: {} }
const listeners = new Set<() => void>()
function set(patch: Partial<OnlineState>) {
  online = { ...online, ...patch }
  listeners.forEach((l) => l())
}
export function useOnline(): OnlineState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => online,
  )
}
export const isOnline = () => !!sb

// ---------------------------------------------------------------------------
// Přihlášení
// ---------------------------------------------------------------------------

let starting: Promise<void> | null = null

/** Spustí se jednou po načtení: anonymní session, profil, odeslání čekajících dat. */
export function startOnline(): Promise<void> {
  if (!sb) return Promise.resolve()
  if (starting) return starting
  starting = (async () => {
    // Návrat z odkazu v e-mailu (PKCE ?code=…): supabase si ho zpracuje sám, my jen uklidíme adresu.
    const { data } = await sb.auth.getSession()
    let session = data.session
    if (!session) session = await signInAnon()
    if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + location.hash)
    await applySession(session)
    subscribe(schedulePush)
    sb.auth.onAuthStateChange((_e, s) => {
      // Volání Supabase uvnitř callbacku by se zaseklo – odložíme ho.
      if (s?.user.id !== online.session?.user.id || s?.user.email !== online.email) setTimeout(() => void applySession(s), 0)
    })
  })().catch((e) => {
    console.warn('[online] start selhal', e)
    set({ ready: true })
  })
  return starting
}

async function applySession(session: Session | null) {
  const prevUser = online.session?.user.id
  set({
    session,
    email: session?.user.email ?? null,
    anonymous: session?.user.is_anonymous ?? true,
  })
  if (!sb || !session) return set({ ready: true })
  const [{ data: prof }, { data: adm }] = await Promise.all([
    sb.from('profiles').select('nickname').eq('id', session.user.id).maybeSingle(),
    sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle(),
  ])
  set({ nickname: prof?.nickname ?? null, admin: !!adm, ready: true })
  // Přihlášení na jiném zařízení: stáhni zálohu a slouč s místním postupem.
  if (prevUser && prevUser !== session.user.id && !session.user.is_anonymous) await pullSave()
  void flushPending()
}

const redirect = () => location.origin + location.pathname

/** Připojí e-mail k anonymnímu hráči (postup zůstane, jen získá přihlášení). */
export async function linkEmail(email: string) {
  if (!sb) throw new Error('offline')
  const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: redirect() })
  if (error) throw error
}

/** Přihlášení na jiném zařízení odkazem v e-mailu. */
export async function signInEmail(email: string) {
  if (!sb) throw new Error('offline')
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: redirect(), captchaToken: await captchaToken() },
  })
  if (error) throw error
}

export async function signOut() {
  if (!sb) return
  await pushSave()
  await sb.auth.signOut()
  await applySession(await signInAnon())
}

/** Smaže účet a všechna data na serveru, pak i postup v tomhle prohlížeči, a začne znovu jako nový anonymní hráč. */
export async function deleteAccount() {
  if (!sb || !online.session) throw new Error('Server není dostupný.')
  const { error } = await sb.rpc('delete_my_account')
  if (error) throw new Error(error.message)
  await sb.auth.signOut({ scope: 'local' })
  localStorage.removeItem('kirk-za-milion-v1')
  window.location.replace('#/')
  window.location.reload()
}

export async function setNickname(nickname: string) {
  if (!sb || !online.session) throw new Error('offline')
  const nick = nickname.trim()
  if (!/^[\p{L}\p{N} _.-]{2,20}$/u.test(nick)) throw new Error('Jméno musí mít 2–20 znaků (písmena, čísla, mezera, _ . -).')
  const { error } = await sb.from('profiles').upsert({ id: online.session.user.id, nickname: nick })
  if (error) throw new Error(error.code === '23505' ? 'Tohle jméno už někdo má.' : error.message)
  set({ nickname: nick })
}

// ---------------------------------------------------------------------------
// Odesílání: denní hry, hlášení, návrhy, hodnocení, záloha
// ---------------------------------------------------------------------------

export async function submitGame(g: GameRecord) {
  if (!sb || !online.session || g.mode !== 'daily' || !g.finishedAt || g.synced) return
  const { data, error } = await sb.rpc('submit_daily', { p_day: g.day })
  if (error) {
    // Den, který už nejde odeslat, nemá smysl zkoušet znovu.
    if (error.code === '22023') update((d) => void (d.games[g.id] && (d.games[g.id].synced = true)))
    console.warn('[online] hra neodeslána', error.message)
    return
  }
  update((d) => {
    const r = d.games[g.id]
    if (r) r.synced = true
  })
  if (data && (data as { score: number }).score !== total(g)) console.warn('[online] server spočítal jiné skóre', data)
  // Po odeslání smí hráč vidět celé slovníky dnešních otázek.
  const answers = { ...online.answers }
  g.qids.forEach((q) => delete answers[q])
  online.answers = answers
  failedAnswers.clear()
  delete online.histograms[g.day]
  delete online.stats[g.day]
  set({})
}

export async function flushPending() {
  if (!sb || !online.session) return
  const s = getState()
  for (const g of Object.values(s.games)) if (g.mode === 'daily' && g.finishedAt && !g.synced) await submitGame(g)

  const reports = s.reports.filter((r) => !r.sent)
  if (reports.length) {
    const { error } = await sb.from('reports').insert(reports.map((r) => ({ user_id: online.session!.user.id, qid: r.qid, input: r.text.slice(0, 80), kind: r.kind })))
    if (!error) update((d) => d.reports.forEach((r) => (r.sent = true)))
  }
  const sugg = s.suggestions.filter((x) => !x.sent)
  if (sugg.length) {
    const { error } = await sb.from('suggestions').insert(sugg.map((x) => ({ user_id: online.session!.user.id, text: x.text.slice(0, 300) })))
    if (!error) update((d) => d.suggestions.forEach((x) => (x.sent = true)))
  }
  const comments = s.ratingComments ?? {}
  const rateKeys = [...new Set([...Object.keys(s.ratings), ...Object.keys(comments)])].filter(
    (k) => /^d\d+$/.test(k) && !s.ratingsSent?.includes(k) && (s.ratings[k] || comments[k]),
  )
  if (rateKeys.length) {
    const now = new Date().toISOString()
    const { error } = await sb.from('ratings').upsert(
      rateKeys.map((k) => ({
        user_id: online.session!.user.id,
        day: +k.slice(1),
        rating: s.ratings[k] ?? null,
        comment: comments[k]?.slice(0, 500) || null,
        updated_at: now,
      })),
    )
    if (!error) update((d) => void (d.ratingsSent = [...new Set([...(d.ratingsSent ?? []), ...rateKeys])]))
  }
  if (s.source && !s.source.sent) {
    const src = s.source
    const { error } = await sb.from('sources').upsert({ user_id: online.session.user.id, source: src.id, detail: src.detail?.slice(0, 100) || null })
    if (!error) update((d) => void (d.source && d.source.id === src.id && d.source.detail === src.detail && (d.source.sent = true)))
  }
  await pushSave()
}

let saveTimer = 0
/** Záloha postupu na server (jen pro hráče s účtem – anonymní ji nepotřebují). */
export async function pushSave() {
  if (!sb || !online.session || online.anonymous) return
  const { settings: _settings, ...rest } = getState()
  await sb.from('saves').upsert({ user_id: online.session.user.id, state: rest, updated_at: new Date().toISOString() })
}
export function schedulePush() {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => void pushSave(), 3000)
}

async function pullSave() {
  if (!sb || !online.session) return
  const { data } = await sb.from('saves').select('state').eq('user_id', online.session.user.id).maybeSingle()
  if (!data?.state) return
  const remote = data.state as Partial<State>
  update((d) => {
    for (const [id, g] of Object.entries(remote.games ?? {})) {
      const mine = d.games[id]
      if (!mine || (!mine.finishedAt && g.finishedAt)) d.games[id] = { ...g, synced: true }
    }
    d.unlimitedCount = Math.max(d.unlimitedCount, remote.unlimitedCount ?? 0)
    for (const [k, v] of Object.entries(remote.creatures ?? {})) d.creatures[k] = Math.min(d.creatures[k] ?? Infinity, v)
    d.ratings = { ...(remote.ratings ?? {}), ...d.ratings }
    d.ratingComments = { ...(remote.ratingComments ?? {}), ...d.ratingComments }
    if (!d.source && remote.source) d.source = { ...remote.source, sent: true }
    d.seenCreatures = [...new Set([...d.seenCreatures, ...(remote.seenCreatures ?? [])])]
  })
}

// ---------------------------------------------------------------------------
// Kontrola odpovědí (slovníky jsou jen na serveru)
// ---------------------------------------------------------------------------

export type CheckResult = { ok: true; answer: Answer; fuzzy: boolean } | { ok: false; reason: 'miss' | 'time' | 'done' }

/** Server si u denní hry zapíše začátek kola (kvůli časovému limitu). */
export async function startRound(day: number, idx: number) {
  if (!sb) return
  await startOnline()
  const { error } = await sb.rpc('start_round', { p_day: day, p_idx: idx })
  if (error) console.warn('[online] start kola', error.message)
}

/** Ověří odpověď na serveru. Vyhodí chybu, když server není dostupný. */
export async function checkAnswer(mode: Mode, day: number, idx: number, q: QuestionDef, raw: string): Promise<CheckResult> {
  const key = normalize(raw, q)
  if (!key) return { ok: false, reason: 'miss' }
  return checkKey(mode, day, idx, q, key)
}

/**
 * Zjistí, jestli kolo denní hry na serveru už neproběhlo (třeba na jiném zařízení).
 * Prázdný klíč server nikam nezapisuje: 'miss' = kolo běží, 'time' = dávno vypršelo, ok = už je zodpovězené.
 */
export function probeRound(day: number, idx: number, q: QuestionDef): Promise<CheckResult> {
  return checkKey('daily', day, idx, q, '')
}

async function checkKey(mode: Mode, day: number, idx: number, q: QuestionDef, key: string): Promise<CheckResult> {
  if (!sb) throw new Error('Hra potřebuje připojení k serveru.')
  await startOnline()
  const { data, error } = await sb.rpc('check_answer', { p_mode: mode, p_day: day, p_idx: idx, p_qid: q.id, p_key: key })
  if (error) throw new Error(error.message)
  const d = data as { ok: boolean; reason?: 'miss' | 'time' | 'done'; canonical: string; tier: Answer['tier']; rank: number; est: number; fuzzy: boolean }
  if (!d.ok) return { ok: false, reason: d.reason ?? 'miss' }
  return { ok: true, answer: { canonical: d.canonical, tier: d.tier, rank: d.rank, est: d.est }, fuzzy: d.fuzzy }
}

const failedAnswers = new Set<string>()

/** Načte slovníky otázek, které hráč smí vidět (uplynulé dny, dohraný dnešek). */
export function loadAnswers(qids: string[]) {
  const missing = qids.filter((q) => !(q in online.answers) && !loading.has('a' + q) && !failedAnswers.has(q))
  if (!sb || !missing.length) return
  missing.forEach((q) => loading.add('a' + q))
  void (async () => {
    await startOnline()
    const { data, error } = await sb.rpc('question_answers', { p_qids: missing })
    missing.forEach((q) => loading.delete('a' + q))
    if (error || !data) return
    const raw = data as Record<string, { c: string; t: Answer['tier']; r: number; e: number }[]>
    const next = { ...online.answers }
    for (const q of missing) {
      if (raw[q]) next[q] = raw[q].map((a) => ({ canonical: a.c, tier: a.t, rank: a.r, est: a.e }))
      else failedAnswers.add(q)
    }
    set({ answers: next })
  })()
}

// ---------------------------------------------------------------------------
// Statistiky
// ---------------------------------------------------------------------------

/** Podíl hráčů se stejnou odpovědí, nebo null (offline / málo hráčů). */
export async function fetchShare(day: number, qid: string, canonical: string): Promise<number | null> {
  if (!sb || !online.session || day < 1) return null
  const { data, error } = await sb.rpc('answer_share', { p_day: day, p_qid: qid, p_canonical: canonical })
  if (error || !data) return null
  const { count, total: tot } = data as { count: number; total: number }
  // Vlastní odpověď ještě není na serveru, tak ji připočteme.
  return tot + 1 >= MIN_PLAYERS ? (count + 1) / (tot + 1) : null
}

const loading = new Set<string>()

export function loadDayStats(day: number) {
  if (!sb || day < 1 || day in online.stats || loading.has('s' + day)) return
  loading.add('s' + day)
  void (async () => {
    await startOnline()
    const { data } = await sb.rpc('day_stats', { p_day: day })
    loading.delete('s' + day)
    if (!data) return set({ stats: { ...online.stats, [day]: null } })
    const raw = data as { players: number; answers: { qid: string; canonical: string | null; tier: number; count: number }[] }
    const counts = new Map<string, Map<string, { count: number; tier: number }>>()
    const totals = new Map<string, number>()
    for (const a of raw.answers) {
      if (!counts.has(a.qid)) counts.set(a.qid, new Map())
      counts.get(a.qid)!.set(a.canonical ?? '', { count: a.count, tier: a.tier })
      totals.set(a.qid, (totals.get(a.qid) ?? 0) + a.count)
    }
    set({ stats: { ...online.stats, [day]: raw.players >= MIN_PLAYERS ? { players: raw.players, counts, totals } : null } })
  })()
}

export function loadHistogram(day: number) {
  if (!sb || day < 1 || day in online.histograms || loading.has('h' + day)) return
  loading.add('h' + day)
  void (async () => {
    await startOnline()
    const { data } = await sb.rpc('day_histogram', { p_day: day })
    loading.delete('h' + day)
    if (data) set({ histograms: { ...online.histograms, [day]: data as Histogram } })
  })()
}

/** Skutečný podíl odpovědi v daném dni, nebo null. */
export function realShare(st: DayStats | null | undefined, qid: string, canonical: string): number | null {
  if (!st) return null
  const tot = st.totals.get(qid)
  const c = st.counts.get(qid)?.get(canonical)?.count ?? 0
  return tot ? c / tot : null
}

// ---------------------------------------------------------------------------
// Žebříček a admin
// ---------------------------------------------------------------------------

export interface Board {
  players: number
  top: { rank: number; nickname: string; score: number; days: number; me: boolean }[]
  me: { rank: number; score: number; days: number } | null
}

export async function fetchLeaderboard(scope: 'day' | 'month', day: number): Promise<Board | null> {
  if (!sb) return null
  await startOnline()
  const { data, error } = await sb.rpc('leaderboard', { p_scope: scope, p_day: day, p_limit: 50 })
  if (error) throw error
  return data as Board
}

export interface ReportGroup {
  qid: string
  question: string | null
  input: string
  kind: string
  count: number
  last_at: string
  ids: number[]
}

export interface AdminFeedback {
  comments: { day: number; rating: number | null; comment: string; at: string }[]
  sources: { source: string; count: number; details: string[] }[]
}

export async function adminData() {
  if (!sb) return null
  const [reports, sugg, ratings, feedback] = await Promise.all([
    sb.rpc('admin_reports'),
    sb.from('suggestions').select('id, text, created_at').eq('status', 'new').order('created_at', { ascending: false }).limit(200),
    sb.rpc('admin_ratings'),
    sb.rpc('admin_feedback'),
  ])
  if (reports.error) throw reports.error
  return {
    reports: (reports.data ?? []) as ReportGroup[],
    suggestions: (sugg.data ?? []) as { id: number; text: string; created_at: string }[],
    ratings: (ratings.data ?? []) as { day: number; avg: number | null; count: number; comments?: number }[],
    comments: ((feedback.data as AdminFeedback | null)?.comments ?? []) as AdminFeedback['comments'],
    sources: ((feedback.data as AdminFeedback | null)?.sources ?? []) as AdminFeedback['sources'],
  }
}

export async function adminResolve(table: 'reports' | 'suggestions', ids: number[], status: string) {
  if (!sb) return
  const { error } = await sb.from(table).update({ status }).in('id', ids)
  if (error) throw error
}

export interface QuestionDraft {
  id: number
  text: string
  topic: string
  num: boolean
  keys: boolean
  note: string | null
  status: 'new' | 'done' | 'rejected'
  created_at: string
}

export async function adminDrafts(): Promise<QuestionDraft[]> {
  if (!sb) return []
  const { data, error } = await sb
    .from('question_drafts')
    .select('id, text, topic, num, keys, note, status, created_at')
    .eq('status', 'new')
    .order('created_at')
  if (error) throw error
  return (data ?? []) as QuestionDraft[]
}

/** Uloží koncept otázky; když vznikl z návrhu hráče, návrh označí jako přijatý. */
export async function adminAddDraft(d: { text: string; topic: string; num: boolean; keys: boolean; note: string }, suggestionId: number | null) {
  if (!sb) throw new Error('Server není dostupný.')
  const { error } = await sb.from('question_drafts').insert({
    text: d.text.trim(),
    topic: d.topic,
    num: d.num,
    keys: d.keys,
    note: d.note.trim() || null,
    suggestion_id: suggestionId,
  })
  if (error) throw error
  if (suggestionId != null) await adminResolve('suggestions', [suggestionId], 'accepted')
}

export async function adminSetDraft(id: number, status: 'done' | 'rejected') {
  if (!sb) return
  const { error } = await sb.from('question_drafts').update({ status }).eq('id', id)
  if (error) throw error
}

/** Přidá odpověď do slovníku (nová odpověď v úrovni, nebo alias k existující) a označí hlášení. */
export async function adminAddAnswer(q: QuestionDef, text: string, tier: number, aliasOf: string | null, reportIds: number[]) {
  if (!sb) throw new Error('Server není dostupný.')
  const key = normalize(text, q)
  if (!key) throw new Error('Z odpovědi po úpravě nic nezbylo.')
  const { error } = await sb.rpc('admin_add_answer', {
    p_qid: q.id,
    p_text: text.trim(),
    p_key: key,
    p_tier: tier,
    p_alias_of: aliasOf,
    p_report_ids: reportIds,
  })
  if (error) throw new Error(error.message)
  // Slovník otázky načteme znovu, ať je nová odpověď hned vidět.
  const next = { ...online.answers }
  delete next[q.id]
  failedAnswers.delete(q.id)
  set({ answers: next })
  loadAnswers([q.id])
}

export async function adminAdditions(): Promise<unknown[]> {
  if (!sb) return []
  const { data, error } = await sb.rpc('admin_additions')
  if (error) throw new Error(error.message)
  return (data ?? []) as unknown[]
}

export interface QuestionStat {
  qid: string
  question: string | null
  plays: number
  missed: number
  tiers: Record<string, number>
  top: { c: string; t: number | null; e: number | null; n: number }[]
  misses: { k: string; n: number }[]
}

export async function adminQuestionStats(): Promise<QuestionStat[]> {
  if (!sb) return []
  const { data, error } = await sb.rpc('admin_question_stats')
  if (error) throw new Error(error.message)
  return (data ?? []) as QuestionStat[]
}
