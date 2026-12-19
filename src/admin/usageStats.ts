import { formatDuration } from '../lib/activeTime'

/** Empty usage statistics stay visible as a dash instead of implying a measured zero. */
export function formatViewStatistic(value?: number): string {
  return value && value > 0 ? value.toLocaleString('en-US') : '—'
}

export function formatTimeStatistic(value?: number): string {
  return value && value > 0 ? formatDuration(value) : '—'
}

/** Content types whose items have a public page of their own, so visits and time are measured for each. */
export const USAGE_STAT_KINDS = ['article', 'episode', 'entity', 'biohacker', 'topic', 'problem']
export const hasUsageStats = (kind: string) => USAGE_STAT_KINDS.includes(kind)
