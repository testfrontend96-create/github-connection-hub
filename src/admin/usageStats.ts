import { formatDuration } from '../lib/activeTime'

/** Empty usage statistics stay visible as a dash instead of implying a measured zero. */
export function formatViewStatistic(value?: number): string {
  return value && value > 0 ? value.toLocaleString('en-US') : '—'
}

export function formatTimeStatistic(value?: number): string {
  return value && value > 0 ? formatDuration(value) : '—'
}

/** Never substitute an average when the median is unavailable. */
export function medianUsageTimes(rows: readonly { slug: string; median_seconds: number | null }[]): Record<string, number> {
  return Object.fromEntries(rows.map(row => [row.slug, row.median_seconds ?? 0]))
}

/** Content types whose items have a public page of their own, so visits and time are measured for each. */
export const USAGE_STAT_KINDS = ['article', 'episode', 'entity', 'biohacker', 'topic', 'problem']
export const hasUsageStats = (kind: string) => USAGE_STAT_KINDS.includes(kind)
