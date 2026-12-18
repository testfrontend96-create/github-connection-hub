import { describe, expect, it } from 'vitest'
import { formatTimeStatistic, formatViewStatistic } from '../src/admin/usageStats'

describe('Admin usage statistic placeholders', () => {
  it('shows a dash for missing or empty view counts', () => {
    expect(formatViewStatistic(undefined)).toBe('—')
    expect(formatViewStatistic(0)).toBe('—')
  })

  it('shows a dash for missing or empty time averages', () => {
    expect(formatTimeStatistic(undefined)).toBe('—')
    expect(formatTimeStatistic(0)).toBe('—')
  })

  it('formats available view and time statistics', () => {
    expect(formatViewStatistic(1234)).toBe('1,234')
    expect(formatTimeStatistic(65)).toBe('1m 5s')
  })
})
