import { analyticsSectionKind, type AnalyticsPage, type HubActivity } from './analyticsData'
import { timeTarget } from '../lib/viewTarget'

export type HubRow = {
  key: string; title: string; type: string; url: string; external?: boolean;
  views?: number | undefined; opens?: number | undefined; median_seconds?: number | null | undefined; total_seconds?: number | undefined; last?: string | null | undefined;
}
export type HubPage = AnalyticsPage & { title: string; path: string }
export const hubActivityKey = (row: Pick<HubActivity, 'kind' | 'slug' | 'path'>) => `${row.kind}:${row.slug}${row.kind === 'faq' ? `:${row.path}` : ''}`

/** FAQ expansions appear in both views and opens; outbound opens remain separate from views. */
export function combinedHubRows(pages: HubPage[], activity: HubActivity[], catalog: HubRow[], sourceFiltered = false): HubRow[] {
  const rows = new Map(catalog.map(row => [row.key, { ...row }]))
  for (const page of pages.filter(p => analyticsSectionKind(p) === 'hub')) {
    const key = `${page.kind}:${page.slug}`
    rows.set(key, { key, title: page.title, url: page.path, type: page.kind === 'problem' ? 'Interest' : page.slug === 'search' ? 'Search' : 'Hub page', views: page.views, median_seconds: page.median_seconds, total_seconds: page.total_seconds, last: page.last_view })
  }
  for (const event of activity) {
    if (event.kind === 'link') {
      const url = event.path || event.slug
      const existing = [...rows.values()].find(row => row.url === url)
      const page = pages.find(page => page.path === url)
      const kind = page?.kind || timeTarget(url)?.kind
      const key = existing?.key || `link:${url}`
      const row = existing || { key, title: page?.title || event.title || url, type: kind ? ({ article: 'Blog article', episode: 'Podcast episode', biohacker: 'Biohacker', entity: 'Insights entry', topic: 'Topic', page: 'Directory' }[kind] || 'Hub link') : 'Hub link', url, external: url.startsWith('https://') }
      rows.set(key, { ...row, opens: sourceFiltered ? undefined : event.opens, last: sourceFiltered ? row.last : [row.last, event.last_open].filter((value): value is string => !!value).sort().at(-1) })
      continue
    }
    const key = hubActivityKey(event)
    const row = rows.get(key) || { key, title: event.slug, type: event.kind === 'faq' ? 'FAQ' : event.kind === 'instagram' ? 'Instagram post' : 'Social media platform', url: event.path || '/', external: event.kind !== 'faq' }
    rows.set(key, { ...row,
      ...(event.kind === 'faq'
        ? { views: sourceFiltered ? undefined : event.opens, opens: sourceFiltered ? undefined : event.opens }
        : { opens: sourceFiltered ? undefined : event.opens }),
      last: sourceFiltered ? undefined : event.last_open,
    })
  }
  return [...rows.values()].sort((a, b) => (b.views || b.opens || 0) - (a.views || a.opens || 0) || a.title.localeCompare(b.title) || a.key.localeCompare(b.key))
}