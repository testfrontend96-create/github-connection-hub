export const PERFORMANCE_URL = 'https://www.biohackers.world/hub'
export const METRICS = [
  ['ttfb', 'Server response (TTFB)', 'ms'], ['fcp', 'First paint (FCP)', 'ms'],
  ['lcp', 'Largest paint (LCP)', 'ms'], ['cls', 'Layout shift (CLS)', ''],
  ['tbt', 'Blocking time estimate', 'ms'], ['longTasks', 'Long tasks', ''],
  ['worstTask', 'Longest pause', 'ms'], ['interaction', 'Sample interaction', 'ms'],
  ['oversized', 'Oversized images', ''], ['jsKB', 'Unpacked JavaScript', 'KB'],
] as const
export type MetricKey = typeof METRICS[number][0]
export type Metrics = Record<MetricKey, number | null>
export type PerformanceRun = { id: string; created_at: string; url: string; width: number; metrics: Metrics }
export const HISTORICAL: Record<'mobile' | 'desktop', { before: Metrics; after: Metrics }> = {
  mobile: {
    before: { ttfb: 1096, fcp: 3228, lcp: 9108, cls: .0003, tbt: 1827, longTasks: 14, worstTask: 666, interaction: 104, oversized: 10, jsKB: null },
    after: { ttfb: 2376, fcp: 4504, lcp: 9180, cls: .0003, tbt: 1696, longTasks: 11, worstTask: 481, interaction: 64, oversized: 4, jsKB: 1634.8 },
  },
  desktop: {
    before: { ttfb: 84, fcp: 332, lcp: 348, cls: .0003, tbt: 4, longTasks: null, worstTask: null, interaction: null, oversized: 12, jsKB: null },
    after: { ttfb: 1186, fcp: 1412, lcp: 1440, cls: .0003, tbt: 2, longTasks: null, worstTask: null, interaction: null, oversized: 8, jsKB: null },
  },
}
/** Signed change: negative means less time, fewer bytes or fewer problems. */
export function changePercent(before: number | null, after: number | null): number | null {
  return before === null || after === null || before === 0 ? null : (after - before) / before * 100
}
export function metricValue(value: number | null, unit: string): string {
  return value === null ? 'Not measured' : `${value.toLocaleString('en-US', { maximumFractionDigits: unit === '' ? 4 : 1 })}${unit ? ` ${unit}` : ''}`
}
export function percentage(value: number | null): string {
  return value === null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
}
