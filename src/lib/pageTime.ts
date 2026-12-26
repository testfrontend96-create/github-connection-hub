import { readChoice, onConsentChange } from './consent'
// Records how long real visitors actively spend on each public page.
import { A, E, EP, H, PR, T } from './data'
import { createActiveTimer } from './activeTime'
import { popularityPath } from './topicPopularity'
import { isLikelyBot, timeTarget } from './viewTarget'
import { currentTrafficArrival, currentVisit, type TrafficArrival } from './trafficSource'

const ENDPOINT = `${import.meta.env['VITE_SUPABASE_URL']}/rest/v1/page_time`
const KEY = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']

const INPUT_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'] as const
export const EARLY_REPORT_MS = 3000

/** keepalive lets the last report finish while the page is closing; the shared client cannot do that. */
function send(row: { visit: string; kind: string; slug: string; seconds: number; interacted: boolean } & TrafficArrival) {
  if (readChoice('analytics') !== 'granted') return
  fetch(ENDPOINT, {
    method: 'POST', keepalive: true, body: JSON.stringify(row),
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  }).catch(() => { /* Timing never interrupts reading. */ })
}

/** Starts timing one page visit; the returned function ends it. Time in a background tab is not counted. */
function startPageTime(path: string): () => void {
  const none = () => {}
  if (typeof window === 'undefined' || !crypto?.randomUUID || isLikelyBot(navigator.userAgent, navigator.webdriver)) return none
  const target = timeTarget(popularityPath(path))
  if (!target) return none
  const known = ({ article: A, episode: EP, entity: E, biohacker: H, topic: T, problem: PR } as Record<string, Record<string, unknown>>)[target.kind]
  if (known && !known[target.slug]) return none
  const visit = currentVisit() || crypto.randomUUID()
  const arrival = currentTrafficArrival()
  const timer = createActiveTimer(performance.now(), document.visibilityState === 'visible')
  // Only real input counts as interaction; scripted events are not trusted by the browser.
  let interacted = false
  const onInput = (event: Event) => { if (event.isTrusted) { interacted = true; stopListening() } }
  const stopListening = () => INPUT_EVENTS.forEach(name => window.removeEventListener(name, onInput, true))
  INPUT_EVENTS.forEach(name => window.addEventListener(name, onInput, { capture: true, passive: true }))
  const flush = () => {
    const seconds = timer.take(performance.now())
    if (seconds > 0) send({ visit, kind: target.kind, slug: target.slug, seconds, interacted, ...arrival })
  }
  // An early report, so a visit still has reading time when the browser drops the closing one.
  const early = window.setTimeout(flush, EARLY_REPORT_MS)
  const onVisibility = () => {
    if (document.visibilityState === 'visible') timer.show(performance.now())
    else { timer.hide(performance.now()); flush() }
  }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', flush)
  return () => {
    clearTimeout(early)
    stopListening()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', flush)
    flush()
  }
}

/** Start only from acceptance; stop immediately on withdrawal, without replaying earlier time. */
export function trackPageTime(path: string): () => void {
  let end: (() => void) | undefined
  const check = () => {
    if (readChoice('analytics') === 'granted') end ??= startPageTime(path)
    else { end?.(); end = undefined }
  }
  check()
  const unsubscribe = onConsentChange(check)
  return () => { unsubscribe(); end?.() }
}
