import { formatDuration } from '../lib/activeTime'

/** Empty usage statistics stay visible as a dash instead of implying a measured zero. */
export function formatViewStatistic(value?: number): string {
  return value && value > 0 ? value.toLocaleString('en-US') : '—'
}

export function formatTimeStatistic(value?: number): string {
  return value && value > 0 ? formatDuration(value) : '—'
}
