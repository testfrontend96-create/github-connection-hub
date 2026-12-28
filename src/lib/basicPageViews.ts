import { readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { popularityPath } from './topicPopularity'
import { isLikelyBot, timeTarget } from './viewTarget'
import { anonymousArrival } from './trafficSource'

// Deduplication lives only in the open document, never in browser storage.
let lastNavigation = ''
export function recordBasicPageView(path: string, navigationKey: string) {
  if (typeof window === 'undefined' || readChoice('analytics') === 'granted' ||
      !googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview') ||
      lastNavigation === navigationKey) return
  const target = timeTarget(popularityPath(path))
  if (!target) return
  lastNavigation = navigationKey
  const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']
  // Only the page, a source category and the referring site name are added to daily totals:
  // no visit id, agent, cookies or individual record is sent.
  const bot = isLikelyBot(navigator.userAgent, navigator.webdriver)
  const arrival = anonymousArrival()
  void fetch(`${import.meta.env['VITE_SUPABASE_URL']}/rest/v1/rpc/count_basic_page_view`, {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ _kind: target.kind, _slug: target.slug, _source: bot ? 'bot' : arrival.source, _referrer: bot ? '' : arrival.referrer }),
  }).catch(() => {})
}