import { recordAnonymousVisitor } from './visitorCounting'
import { readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { popularityPath } from './topicPopularity'
import { timeTarget } from './viewTarget'
import { anonymousTrafficSource, arrivedOnLegacyLink } from './trafficSource'
import { sendAnonymousTraffic } from './anonymousTraffic'

// Deduplication lives only in the open document, never in browser storage.
let lastNavigation = ''
export function recordBasicPageView(path: string, navigationKey: string) {
  if (typeof window === 'undefined' ||
      !googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview') ||
      lastNavigation === navigationKey) return
  const target = timeTarget(popularityPath(path))
  if (!target) return
  lastNavigation = navigationKey
  recordAnonymousVisitor(target.kind, target.slug, anonymousTrafficSource(), arrivedOnLegacyLink())
  if (readChoice('analytics') === 'granted') return
  sendAnonymousTraffic({ _kind: target.kind, _slug: target.slug, _source: anonymousTrafficSource(), ...(arrivedOnLegacyLink() ? { legacy: true as const } : {}) })
}