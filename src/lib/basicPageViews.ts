import { readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { popularityPath } from './topicPopularity'
import { timeTarget } from './viewTarget'
import { anonymousTrafficSource } from './trafficSource'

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
  // Category only: no page URL, referrer, visit id, agent, cookies or individual record.
  void fetch(`${import.meta.env['VITE_SUPABASE_URL']}/rest/v1/rpc/count_basic_page_view`, {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ _kind: target.kind, _slug: target.slug, _source: anonymousTrafficSource() }),
  }).catch(() => {})
}