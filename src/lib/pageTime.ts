import { readChoice, onConsentChange } from './consent'
// Records how long real visitors actively spend on each public page.
import { A, E, EP, H, PR, T } from './data'
import { createActiveTimer } from './activeTime'
import { popularityPath } from './topicPopularity'
import { isLikelyBot, timeTarget } from './viewTarget'
import { anonymousArrival, currentTrafficArrival, currentVisit, type TrafficArrival } from './trafficSource'
import { googleAnalyticsPublicHost } from './googleAnalytics'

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
  if (typeof window === 'undefined' || isLikelyBot(navigator.userAgent, navigator.webdriver)) return none
  const target = timeTarget(popularityPath(path))
  if (!target) return none
  const known = ({ article: A, episode: EP, entity: E, biohacker: H, topic: T, problem: PR } as Record<string, Record<string, unknown>>)[target.kind]
  if (known && !known[target.slug]) return none
  if (readChoice('analytics') !== 'granted') {
    if (!googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview')) return none
    const timer = createActiveTimer(performance.now(), document.visibilityState === 'visible')
    // Read now: by the time this visit ends, the next page's arrival has replaced it.
    const source = anonymousArrival().source
    let finished = false
    const onVisibility = () => {
      if (document.visibilityState === 'visible') timer.show(performance.now())
      else timer.hide(performance.now())
    }
    const finish = () => {
      if (finished) return
      finished = true
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', finish)
      const seconds = timer.take(performance.now())
      if (seconds < 5) return
      // One aggregate sample per page and source category, with no ID, agent, cookies or browsing history.
      void fetch(`${import.meta.env['VITE_SUPABASE_URL']}/rest/v1/rpc/count_basic_page_time`, {
        method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ _kind: target.kind, _slug: target.slug, _seconds: seconds, _source: source }),
      }).catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', finish)
    return finish
  }
  if (!crypto?.randomUUID) return none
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

/** Anonymous page duration is always available; attributed timing requires acceptance. */
export function trackPageTime(path: string): () => void {
  let end: (() => void) | undefined
  let detailed: boolean | undefined
  const check = () => {
    const next = readChoice('analytics') === 'granted'
    if (next === detailed) return
    end?.()
    detailed = next
    end = startPageTime(path)
  }
  check()
  const unsubscribe = onConsentChange(check)
  return () => { unsubscribe(); end?.() }
}
