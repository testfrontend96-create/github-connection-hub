import { analyticsSectionKind, type AnalyticsPage, type HubActivity } from './analyticsData'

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