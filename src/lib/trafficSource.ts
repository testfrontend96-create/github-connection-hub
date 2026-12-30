import { readChoice } from './consent'
/** Page-arrival attribution, not visitor identity or first-session attribution. */
export const TRAFFIC_SOURCES = ['direct', 'search', 'internal', 'social', 'referral', 'campaign', 'unknown', 'bot'] as const
export type TrafficSource = typeof TRAFFIC_SOURCES[number]
export type TrafficArrival = { source: TrafficSource; referrer: string }
export const SOURCE_LABEL: Record<TrafficSource, string> = {
  direct: 'Direct', search: 'Search engines', internal: 'On-site Nav', social: 'Social media', referral: 'External referrals', campaign: 'Campaign links', unknown: 'Unknown', bot: 'Bots',
}

/** Keep recognizable automated visits out of the human traffic-source categories. */
export function pageViewArrival(arrival: TrafficArrival, automated: boolean): TrafficArrival {
  return automated ? { ...arrival, source: 'bot' } : arrival
}
const searchHost = /(^|\.)(google\.(com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})|bing\.com|duckduckgo\.com|search\.yahoo\.com|search\.brave\.com|ecosia\.org|yandex\.(com|[a-z]{2})|baidu\.com)$/i
const socialHost = /(^|\.)(instagram\.com|facebook\.com|fb\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|t\.co|linkedin\.com|lnkd\.in|tiktok\.com|pinterest\.com|reddit\.com)$/i
const sameSite = (a: string, b: string) => a === b || ([a, b].every(h => h === 'biohackers.world' || h.endsWith('.biohackers.world')))

export function classifyTrafficArrival(url: string, referrer: string, previousPath = ''): TrafficArrival {
  try {
    const current = new URL(url)
    if (previousPath) return { source: 'internal', referrer: (previousPath.split(/[?#]/)[0] ?? '').slice(0, 500) }
    if (current.searchParams.has('utm_source') || current.searchParams.has('utm_medium')) {
      const medium = current.searchParams.get('utm_medium') || ''
      const source = current.searchParams.get('utm_source') || ''
      const channel = /^(organic|cpc|ppc|paidsearch)$/i.test(medium) ? 'search' : /social/i.test(medium) || /^(instagram|facebook|youtube|twitter|linkedin|tiktok)$/i.test(source) ? 'social' : 'campaign'
      return { source: channel, referrer: source.replace(/[^a-z0-9._-]/gi, '').slice(0, 100) }
    }
    if (!referrer) return { source: 'direct', referrer: '' }
    const from = new URL(referrer)
    if (sameSite(from.hostname, current.hostname)) return { source: 'internal', referrer: from.pathname.slice(0, 500) }
    return { source: searchHost.test(from.hostname) ? 'search' : socialHost.test(from.hostname) ? 'social' : 'referral', referrer: from.hostname.slice(0, 500) }
  } catch { return { source: 'unknown', referrer: '' } }
}

/** Old-site Blog filter links (`?categories=443,512`): nothing on the Hub links to them, so only crawlers replaying stale URLs arrive this way. */
export function legacyFilterLink(search: string): boolean {
  try { return /^\d+(,\d+)*,?$/.test(new URLSearchParams(search).get('categories') ?? '') } catch { return false }
}

let legacy = false
let currentPath = ''
let previousBrowserPath = ''
let arrival: TrafficArrival = { source: 'unknown', referrer: '' }
let visit = ''
const newVisit = () => { try { return crypto.randomUUID() } catch { return '' } }
/** Run before the page's view/time effects; repeated renders retain the arrival. */
export function beginTrafficArrival(path: string) {
  if (typeof window === 'undefined') return
  if (readChoice('analytics') !== 'granted') visit = ''
  if (path === currentPath) return
  arrival = classifyTrafficArrival(location.href, document.referrer, previousBrowserPath)
  currentPath = path
  legacy = legacyFilterLink(location.search)
  visit = readChoice('analytics') === 'granted' ? newVisit() : ''
  previousBrowserPath = location.pathname
}
/** Only the category leaves the browser for anonymous aggregate counters. */
export const anonymousTrafficSource = (): TrafficSource => arrival.source
/** Whether the current page was opened through an old-site filter link; only this yes/no leaves the browser, never the address. */
export const arrivedOnLegacyLink = () => legacy
export function resetTrafficArrival() {
  currentPath = ''; previousBrowserPath = ''; visit = ''; legacy = false; arrival = { source: 'unknown', referrer: '' }
}
export const currentTrafficArrival = () => readChoice('analytics') === 'granted' ? ({ ...arrival }) : ({ source: 'unknown' as const, referrer: '' })
/** One id per page arrival, shared by the view and its reading time so the two can be matched. */
export const currentVisit = () => readChoice('analytics') === 'granted' ? visit || (visit = newVisit()) : ''
