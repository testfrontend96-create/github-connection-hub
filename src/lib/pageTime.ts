// Records how long real visitors actively spend on each public page.
import { A, E, EP, H, PR, T } from './data'
import { createActiveTimer } from './activeTime'
import { popularityPath } from './topicPopularity'
import { isLikelyBot, timeTarget } from './viewTarget'
import { currentTrafficArrival, type TrafficArrival } from './trafficSource'

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/page_time`
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** keepalive lets the last report finish while the page is closing; the shared client cannot do that. */
function send(row: { visit: string; kind: string; slug: string; seconds: number } & TrafficArrival) {
  fetch(ENDPOINT, {
    method: 'POST', keepalive: true, body: JSON.stringify(row),
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  }).catch(() => { /* Timing never interrupts reading. */ })
}

/** Starts timing one page visit; the returned function ends it. Time in a background tab is not counted. */
export function trackPageTime(path: string): () => void {
  const none = () => {}
  if (typeof window === 'undefined' || !crypto?.randomUUID || isLikelyBot(navigator.userAgent, navigator.webdriver)) return none
  const target = timeTarget(popularityPath(path))
  if (!target) return none
  const known = ({ article: A, episode: EP, entity: E, biohacker: H, topic: T, problem: PR } as Record<string, Record<string, unknown>>)[target.kind]
  if (known && !known[target.slug]) return none
  const visit = crypto.randomUUID()
  const arrival = currentTrafficArrival()
  const timer = createActiveTimer(performance.now(), document.visibilityState === 'visible')
  const flush = () => {
    const seconds = timer.take(performance.now())
    if (seconds > 0) send({ visit, kind: target.kind, slug: target.slug, seconds, ...arrival })
  }
  const onVisibility = () => {
    if (document.visibilityState === 'visible') timer.show(performance.now())
    else { timer.hide(performance.now()); flush() }
  }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', flush)
  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', flush)
    flush()
  }
}
