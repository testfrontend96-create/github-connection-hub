import { describe, expect, it } from 'bun:test'
import { analyticsPage, sortAnalyticsPages, type AnalyticsPage } from '../src/admin/analyticsData'

describe('Analytics pagination', () => {
  it('keeps all 205 pages accessible, most viewed first, in pages of 100', () => {
    const rows: AnalyticsPage[] = Array.from({ length: 205 }, (_, i) => ({ kind: 'article', slug: String(i), views: i, visits: 0, median_seconds: null, total_seconds: 0, last_view: null }))
    const sorted = sortAnalyticsPages(rows)
    const screens = [1, 2, 3].map(n => analyticsPage(sorted, n))
    expect(screens.map(s => s.items.length)).toEqual([100, 100, 5])
    expect(screens.flatMap(s => s.items).map(p => p.views)).toEqual(Array.from({ length: 205 }, (_, i) => 204 - i))
    expect(screens[2]).toMatchObject({ page: 3, count: 3, start: 201, end: 205, total: 205 })
  })
  it('paginates referring sites without discarding entries beyond 100', () => {
    const rows = Array.from({ length: 101 }, (_, i) => `site-${i}`)
    expect(analyticsPage(rows, 2).items).toEqual(['site-100'])
    expect(rows).toHaveLength(101)
  })
  it('clamps out-of-range pages after filtering and handles no matches', () => {
    expect(analyticsPage(['match'], 3)).toMatchObject({ page: 1, items: ['match'] })
    expect(analyticsPage([], 2)).toMatchObject({ page: 1, count: 1, start: 0, end: 0 })
    expect(analyticsPage(['match'], NaN).page).toBe(1)
  })
})