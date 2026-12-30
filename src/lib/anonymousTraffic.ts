import { hubPath } from './hubAddress'

const DIRECT_ENDPOINT = 'https://biohacking-hub.lovable.app/api/anonymous-traffic'
const PROXIED_HOSTS = new Set(['www.biohackers.world', 'biohackers.world'])

export function anonymousTrafficEndpoint(hostname = typeof location === 'undefined' ? '' : location.hostname) {
  return PROXIED_HOSTS.has((hostname || '').toLowerCase()) ? DIRECT_ENDPOINT : hubPath('/api/anonymous-traffic')
}

/** What the browser adds for the Admin-started Traffic Log; the server saves it only while that log is on. */
export type TrafficDetail = {
  view: string; tab?: string; path?: string; host?: string; referrer?: string; languages?: string; timezone?: string
  screen?: string; viewport?: string; dpr?: number; touch?: number; cores?: number; memory?: number; platform?: string; navigation?: string
}

// Ids exist only while an Admin has the Traffic Log on, and live only in the open document; nothing is stored in the browser.
let tab = ''
let views = 0
const pending = new Map<string, string>()
const newId = () => { try { return crypto.randomUUID() } catch { return '' } }
/** The id of the logged view of this page, if any, so its reading time can be matched; read once. */
export function takeDetailView(kind: string, slug: string) {
  const key = `${kind}:${slug}`
  const id = pending.get(key) || ''
  pending.delete(key)
  return id
}

export function viewDetail(id: string): TrafficDetail | undefined {
  if (!id || typeof window === 'undefined') return undefined
  tab ||= newId()
  const detail: TrafficDetail = { view: id }
  const text = (key: 'path' | 'host' | 'referrer' | 'languages' | 'timezone' | 'screen' | 'viewport' | 'platform' | 'navigation', value: unknown, max: number) => {
    if (typeof value === 'string' && value) detail[key] = value.slice(0, max)
  }
  const number = (key: 'dpr' | 'touch' | 'cores' | 'memory', value: unknown, whole: boolean) => {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) detail[key] = whole ? Math.round(value) : Math.round(value * 100) / 100
  }
  try {
    if (tab) detail.tab = tab
    text('path', location.pathname + location.search, 500)
    text('host', location.hostname, 100)
    text('referrer', document.referrer, 500)
    text('languages', (navigator.languages || [navigator.language]).join(', '), 200)
    text('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone, 64)
    text('screen', `${screen.width}x${screen.height}`, 24)
    text('viewport', `${window.innerWidth}x${window.innerHeight}`, 24)
    text('platform', navigator.platform, 64)
    const first = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    text('navigation', views > 1 ? 'in-app' : first?.type || 'navigate', 24)
    number('dpr', window.devicePixelRatio, false)
    number('touch', navigator.maxTouchPoints, true)
    number('cores', navigator.hardwareConcurrency, true)
    number('memory', (navigator as Navigator & { deviceMemory?: number }).deviceMemory, false)
  } catch { /* Whatever was read so far is enough. */ }
  return detail
}

function post(body: unknown) {
  // text/plain keeps cross-origin keepalive reports from triggering a CORS preflight on pagehide.
  return fetch(anonymousTrafficEndpoint(), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(body),
  })
}

/** Aggregate reports; never fall back to the old unchecked direct counter. Details follow only when the server says the Admin Traffic Log is on. */
export function sendAnonymousTraffic(args: { _kind: string; _slug: string; _source: string; _seconds?: number; legacy?: true }) {
  const automated = navigator.webdriver === true
  if (args._seconds !== undefined) {
    const view = takeDetailView(args._kind, args._slug)
    void post({ ...args, automated, ...(view ? { detail: { view } } : {}) }).catch(() => { /* Measurement never interrupts reading. */ })
    return
  }
  views += 1
  void post({ ...args, automated }).then(async response => {
    if (response?.status !== 200) return
    const answer = await response.json() as { log?: boolean }
    const detail = answer?.log === true ? viewDetail(newId()) : undefined
    if (!detail) return
    pending.set(`${args._kind}:${args._slug}`, detail.view)
    await post({ ...args, automated, detail })
  }).catch(() => { /* Measurement never interrupts reading. */ })
}
