import { readChoice } from './consent'
import { useSyncExternalStore } from 'react'
import { supabase } from '../integrations/supabase/client'
import { A, E, H, PR, T, rebuildContent } from './data'
import { trackView } from './remote'
import { viewTarget } from './viewTarget'
import { popularityPath, setTopicPageViews, shouldCountHubView } from './topicPopularity'

let version = 0
let pending: Promise<void> | null = null
let lastViewKey = ''
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const useTopicRankingVersion = () => useSyncExternalStore(subscribe, () => version, () => 0)

/** Only aggregate page totals travel to the browser; no visitor records. */
async function loadTopicRanking() {
  try {
    const { data, error } = await supabase.rpc('hub_ranking_views')
    if (error || !Array.isArray(data)) return
    const pages = data.filter((p): p is { path: string; views: number } =>
      !!p && typeof p === 'object' && 'path' in p && 'views' in p
      && typeof p['path'] === 'string' && typeof p['views'] === 'number' && p['views'] >= 0)
    setTopicPageViews(pages)
    rebuildContent()
    version += 1
    listeners.forEach(listener => listener())
  } catch { /* Keep the last successful ranking while offline. */ }
}

export function refreshTopicRanking(): Promise<void> {
  if (!pending) pending = loadTopicRanking().finally(() => { pending = null })
  return pending
}

export async function recordRankingView(path: string, navigationKey: string) {
  if (readChoice('analytics') !== 'granted' || lastViewKey === navigationKey || !shouldCountHubView(window.location.hostname, path, navigator.userAgent, navigator.webdriver)) return
  const [, section, slug] = popularityPath(path).split('/')
  const kind = section === 'topics' ? 'topic' : 'article'
  if (!slug || !(kind === 'topic' ? T[slug] : A[slug])) return
  lastViewKey = navigationKey
  try {
    const { error } = await supabase.rpc('record_hub_view', { _kind: kind, _slug: slug })
    if (!error) await refreshTopicRanking()
  } catch { /* Counting never interrupts reading. */ }
}

/** Counts a view of any public page that has no counter of its own (articles and episodes count themselves). */
export function recordPageView(path: string) {
  const target = viewTarget(popularityPath(path))
  if (!target) return
  const known = { entity: E, biohacker: H, topic: T, problem: PR }[target.kind as string]
  if (known && !known[target.slug]) return
  trackView(target.kind, target.slug)
}
