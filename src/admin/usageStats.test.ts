import { describe, expect, it } from 'vitest'
import { formatTimeStatistic, formatViewStatistic, medianUsageTimes } from './usageStats'

describe('Admin usage statistic placeholders', () => {
  it('shows a dash for missing or empty view counts', () => {
    expect(formatViewStatistic(undefined)).toBe('—')
    expect(formatViewStatistic(0)).toBe('—')
  })

  it('shows a dash for missing or empty time medians', () => {
    expect(formatTimeStatistic(undefined)).toBe('—')
    expect(formatTimeStatistic(0)).toBe('—')
  })

  it('formats available view and time statistics', () => {
    expect(formatViewStatistic(1234)).toBe('1,234')
    expect(formatTimeStatistic(65)).toBe('1m 5s')
  })

  it('uses the median instead of the average, including when median data is absent', () => {
    const rows = [
      { slug: 'outlier', median_seconds: 20, avg_seconds: 610 },
      { slug: 'missing', median_seconds: null, avg_seconds: 100 },
    ]
    const times = medianUsageTimes(rows)
    expect(times['outlier']).toBe(20)
    expect(formatTimeStatistic(times['missing'])).toBe('—')
  })
})
