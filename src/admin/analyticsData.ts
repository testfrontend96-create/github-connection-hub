/** Shapes the Hub's own visit records for the Admin Analytics page. */
import { TRAFFIC_SOURCES, type TrafficSource } from '../lib/trafficSource'

export type AnalyticsSourceFilter = TrafficSource | '' | 'people'
export const DEFAULT_ANALYTICS_SOURCE: AnalyticsSourceFilter = 'people'

/** The default excludes automation without hiding any human traffic-source category. */
export function analyticsSourceMatches(source: TrafficSource, filter: AnalyticsSourceFilter): boolean {
  if (!filter) return true
  if (filter === 'people') return source !== 'bot'
  return source === filter
}
export type AnalyticsPage = { kind: string; slug: string; views: number; visits: number; median_seconds: number | null; total_seconds: number; last_view: string | null }
export type AnalyticsDay = { day: string; views: number; seconds: number }
export type AnalyticsHour = { hour: string; views: number; seconds: number }
export type HubActivity = { kind: 'instagram' | 'social' | 'faq' | 'link'; slug: string; path?: string; title?: string; opens: number; last_open: string | null }
export type HubActivityData = { days: number; activity: HubActivity[] }

export type AnalyticsTotals = { views: number; pages: number; visits: number; total_seconds: number; median_seconds: number | null }

export type AnalyticsData = {
  days: number
  anonymous_views?: number
  totals: AnalyticsTotals
  section_totals?: Record<string, AnalyticsTotals>
  section_charts?: Record<string, { daily: AnalyticsDay[]; hourly: AnalyticsHour[] }>
  pages: AnalyticsPage[]
  daily: AnalyticsDay[]
  hourly: AnalyticsHour[]
  sources: { source: TrafficSource; views: number }[]
  referrers: { source: TrafficSource; referrer: string; views: number }[]
}

export const ANALYTICS_PERIODS: [number, string][] = [[1, '1 day'], [3, '3 days'], [7, '7 days'], [30, '30 days'], [90, '90 days']]

const EMPTY_ANALYTICS_TOTALS: AnalyticsTotals = { views: 0, pages: 0, visits: 0, total_seconds: 0, median_seconds: null }

/** Use the overall totals for All, or the exact totals for the selected By section filter. */
export function analyticsTotalsForSection(data: AnalyticsData, section: string): AnalyticsTotals {
  return section ? data.section_totals?.[section] ?? EMPTY_ANALYTICS_TOTALS : data.totals
}

/** Keep the full period axis while using only views from the selected section. */
export function analyticsChartForSection(data: AnalyticsData, section: string) {
  if (!section) return { daily: data.daily, hourly: data.hourly }
  const selected = data.section_charts?.[section]
  const daily = new Map((selected?.daily ?? []).map(row => [row.day, row.views]))
  const hourly = new Map((selected?.hourly ?? []).map(row => [new Date(row.hour).getTime(), row.views]))
  return {
    daily: data.daily.map(row => ({ ...row, views: daily.get(row.day) ?? 0, seconds: 0 })),
    hourly: (data.hourly ?? []).map(row => ({ ...row, views: hourly.get(new Date(row.hour).getTime()) ?? 0, seconds: 0 })),
  }
}

/** Keep the overview filters first, then rank regular sources by views, with Unknown and Bots last. */
export function sortAnalyticsSources(sources: AnalyticsData['sources']): TrafficSource[] {
  const views = new Map<TrafficSource, number>()
  for (const row of sources) views.set(row.source, (views.get(row.source) ?? 0) + row.views)
  const regular = TRAFFIC_SOURCES.filter(source => source !== 'unknown' && source !== 'bot')
  return [
    ...regular.sort((a, b) => (views.get(b) ?? 0) - (views.get(a) ?? 0) || TRAFFIC_SOURCES.indexOf(a) - TRAFFIC_SOURCES.indexOf(b)),
    'unknown',
    'bot',
  ]
}

/** Display every matching entry in screenfuls of 100, without limiting tracking. */
export function analyticsPage<T>(items: T[], requested: number) {
  const count = Math.max(1, Math.ceil(items.length / 100))
  const page = Math.min(count, Math.max(1, Number.isFinite(requested) ? Math.floor(requested) : 1))
  const start = (page - 1) * 100
  return { items: items.slice(start, start + 100), page, count, start: items.length ? start + 1 : 0, end: Math.min(start + 100, items.length), total: items.length }
}

export const ANALYTICS_TIME_ZONE = 'America/Los_Angeles'

/** Format timestamps in the same Pacific calendar used by the Analytics aggregates. */
export function analyticsDate(timestamp: string): string {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return '—'
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ANALYTICS_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const part = (type: string) => parts.find(p => p.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** Label an hourly Analytics bar in the same Pacific calendar as its total. */
export function analyticsHour(timestamp: string): string {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    timeZone: ANALYTICS_TIME_ZONE, hour: 'numeric', hour12: true,
  }).format(date)
}

/** Publication calendar dates are already dates; only timestamps need Pacific conversion. */
export function analyticsPublishDate(date?: string): string | undefined {
  if (!date) return undefined
  const formatted = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : analyticsDate(date)
  return formatted === '—' ? undefined : formatted
}

export type AnalyticsCreationRow = { kind: string; slug: string; created_at: string }

/** Keep the earliest Admin creation record for each entry. */
export function analyticsCreationDates(rows: AnalyticsCreationRow[]): Record<string, string> {
  const dates: Record<string, string> = {}
  for (const row of rows) {
    if (!row.kind || !row.slug) continue
    const date = analyticsPublishDate(row.created_at)
    if (!date) continue
    const key = `${row.kind}:${row.slug}`
    const previous = dates[key]
    if (!previous || date < previous) dates[key] = date
  }
  return dates
}

/** Use an explicit publication date first, then the entry's recorded creation date. */
export function analyticsPageDate(entry: { date?: string; created?: string; createdAt?: string } | undefined, created?: string): string | undefined {
  return analyticsPublishDate(entry?.date) ?? analyticsPublishDate(entry?.created) ?? analyticsPublishDate(entry?.createdAt) ?? analyticsPublishDate(created)
}

/** Four equal, whole-view intervals with a readable ceiling above the busiest day. */
export function analyticsViewScale(daily: Pick<AnalyticsDay, 'views'>[]): number[] {
  const target = Math.max(1, ...daily.map(d => d.views)) / 4
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const step = Math.max(1, ([1, 2, 5, 10].find(n => n * magnitude >= target) || 10) * magnitude)
  return [0, 1, 2, 3, 4].map(n => n * step)
}

export const SECTION_LABEL: Record<string, string> = {
  page: 'Main pages', hub: 'Hub', article: 'Blog', episode: 'Podcast', entity: 'Insights', topic: 'Topics', biohacker: 'Biohackers',
}
const MAIN_PAGE: Record<string, string> = {
  home: 'Hub', blog: 'Blog', podcast: 'Podcast', 'knowledge-base': 'Insights', biohackers: 'Top Biohackers',
  reports: 'Reports', social: 'Social', about: 'About', search: 'Search',
}
const DETAIL_PATH: Record<string, string> = { article: 'articles', episode: 'podcast', entity: 'knowledge', biohacker: 'biohackers', topic: 'topics', problem: 'interests' }

/** The public address of a measured page, relative to the Hub. */
export function analyticsPath(kind: string, slug: string): string {
  if (kind === 'page') return slug === 'home' ? '/' : `/${slug}`
  return `/${DETAIL_PATH[kind] || kind}/${slug}`
}

/** A readable name: the item's own title when it is known, else the main page name or the address. */
export function analyticsTitle(kind: string, slug: string, known?: { title?: string; name?: string }): string {
  if (kind === 'page') return MAIN_PAGE[slug] || slug
  if (kind === 'biohacker') return known?.name || slug
  return known?.title || known?.name || slug
}

/** Most viewed first; equal views fall back to total time spent, then a stable name order. */
export function sortAnalyticsPages(pages: AnalyticsPage[]): AnalyticsPage[] {
  return [...pages].sort((a, b) => b.views - a.views || b.total_seconds - a.total_seconds || `${a.kind}:${a.slug}`.localeCompare(`${b.kind}:${b.slug}`))
}

const SECTION_ORDER = ['page', 'hub', 'article', 'episode', 'entity', 'biohacker', 'topic']

/** Keep directories in Main pages and group related detail pages together. */
export function analyticsSectionKind(page: Pick<AnalyticsPage, 'kind' | 'slug'>): string {
  if (page.kind === 'topic') return 'entity'
  if (page.kind === 'problem' || (page.kind === 'page' && ['home', 'social', 'search'].includes(page.slug))) return 'hub'
  return page.kind
}

/** Median of daily page-view totals, respecting the selected section. */
export function analyticsMedianPageViewsPerDay(data: AnalyticsData, section = ''): number | undefined {
  const views = analyticsChartForSection(data, section).daily
    .map(day => day.views)
    .filter(view => Number.isFinite(view) && view > 0)
    .sort((a, b) => a - b)
  if (!views.length) return undefined
  const middle = Math.floor(views.length / 2)
  const upper = views[middle] ?? 0
  if (views.length % 2) return upper
  return ((views[middle - 1] ?? 0) + upper) / 2
}

/** Detail labels identify Insights entry types without splitting the section filter. */
export function analyticsSectionLabel(page: Pick<AnalyticsPage, 'kind' | 'slug'>, entryTypeLabel?: string): string {
  if (page.kind === 'topic') return 'Insights - Topic'
  if (page.kind === 'entity' && entryTypeLabel) return `Insights - ${entryTypeLabel}`
  return SECTION_LABEL[analyticsSectionKind(page)] || page.kind
}

/** Views and time per section, in navigation order rather than by popularity. */
export function analyticsSections(pages: AnalyticsPage[]): { kind: string; label: string; views: number; pages: number; seconds: number }[] {
  const out = new Map<string, { kind: string; label: string; views: number; pages: number; seconds: number }>()
  out.set('hub', { kind: 'hub', label: SECTION_LABEL['hub'] ?? 'Hub', views: 0, pages: 0, seconds: 0 })
  out.set('biohacker', { kind: 'biohacker', label: SECTION_LABEL['biohacker'] ?? 'Biohackers', views: 0, pages: 0, seconds: 0 })
  for (const p of pages) {
    const kind = analyticsSectionKind(p)
    const s = out.get(kind) || { kind, label: SECTION_LABEL[kind] || kind, views: 0, pages: 0, seconds: 0 }
    s.views += p.views; s.pages += 1; s.seconds += p.total_seconds
    out.set(kind, s)
  }
  const rank = (kind: string) => { const i = SECTION_ORDER.indexOf(kind); return i < 0 ? SECTION_ORDER.length : i }
  return [...out.values()].sort((a, b) => rank(a.kind) - rank(b.kind) || a.label.localeCompare(b.label))
}
