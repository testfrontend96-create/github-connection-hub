import { describe, expect, it } from 'vitest'
import { analyticsChartForSection, analyticsMedianPageViewsPerDay, analyticsTotalsForSection, sortAnalyticsSources, type AnalyticsData } from './analyticsData'

describe('sortAnalyticsSources', () => {
  it('ranks regular sources by views and keeps Unknown and Bots last', () => {
    expect(sortAnalyticsSources([
      { source: 'direct', views: 4 },
      { source: 'search', views: 20 },
      { source: 'internal', views: 12 },
      { source: 'social', views: 0 },
      { source: 'referral', views: 7 },
      { source: 'campaign', views: 20 },
      { source: 'unknown', views: 99 },
      { source: 'bot', views: 1000 },
    ])).toEqual(['search', 'campaign', 'internal', 'referral', 'direct', 'social', 'unknown', 'bot'])
  })

  it('keeps the regular source order when view totals are equal or missing', () => {
    expect(sortAnalyticsSources([
      { source: 'bot', views: 10 },
      { source: 'unknown', views: 5 },
    ])).toEqual(['direct', 'search', 'internal', 'social', 'referral', 'campaign', 'unknown', 'bot'])
  })
})

describe('analyticsTotalsForSection', () => {
  const data: AnalyticsData = {
    days: 30,
    totals: { views: 100, pages: 10, visits: 20, total_seconds: 500, median_seconds: 25 },
    section_totals: {
      article: { views: 40, pages: 4, visits: 8, total_seconds: 240, median_seconds: 30 },
    },
    pages: [], daily: [], hourly: [], sources: [], referrers: [],
  }

  it('uses the overall totals when All sections is selected', () => {
    expect(analyticsTotalsForSection(data, '')).toBe(data.totals)
  })

  it('uses the selected section totals for views, page count and time', () => {
    expect(analyticsTotalsForSection(data, 'article')).toEqual(data.section_totals?.['article'])
  })

  it('shows zeroed totals for a section with no recorded visits', () => {
    expect(analyticsTotalsForSection(data, 'biohacker')).toEqual({ views: 0, pages: 0, visits: 0, total_seconds: 0, median_seconds: null })
  })
})

describe('analyticsChartForSection', () => {
  const data: AnalyticsData = {
    days: 3,
    totals: { views: 30, pages: 2, visits: 0, total_seconds: 0, median_seconds: null },
    pages: [], sources: [], referrers: [],
    daily: [{ day: '2026-12-27', views: 20, seconds: 0 }, { day: '2026-12-28', views: 10, seconds: 0 }],
    hourly: [{ hour: '2026-12-28T08:00:00+00:00', views: 10, seconds: 0 }, { hour: '2026-12-28T09:00:00+00:00', views: 5, seconds: 0 }],
    section_charts: { article: {
      daily: [{ day: '2026-12-28', views: 4, seconds: 0 }],
      hourly: [{ hour: '2026-12-28T08:00:00Z', views: 4, seconds: 0 }],
    } },
  }

  it('keeps the source-filtered overall series for All sections', () => {
    expect(analyticsChartForSection(data, '').daily).toBe(data.daily)
    expect(analyticsChartForSection(data, '').hourly).toBe(data.hourly)
  })

  it('filters daily views by section while keeping zero-view dates', () => {
    expect(analyticsChartForSection(data, 'article').daily.map(row => row.views)).toEqual([0, 4])
  })

  it('filters hourly views by section and matches equivalent timestamp formats', () => {
    expect(analyticsChartForSection({ ...data, days: 1 }, 'article').hourly.map(row => row.views)).toEqual([4, 0])
  })

  it('shows zero views rather than all traffic for an empty section', () => {
    const chart = analyticsChartForSection(data, 'biohacker')
    expect(chart.daily.map(row => row.views)).toEqual([0, 0])
    expect(chart.hourly.map(row => row.views)).toEqual([0, 0])
  })

  it('calculates the median of daily page views while ignoring zero-view days', () => {
    expect(analyticsMedianPageViewsPerDay(data)).toBe(15)
    expect(analyticsMedianPageViewsPerDay(data, 'article')).toBe(4)
    expect(analyticsMedianPageViewsPerDay({ ...data, daily: [{ day: '2026-12-17', views: 0, seconds: 0 }, ...data.daily] })).toBe(15)
  })

  it('returns no median when there are no recorded daily views', () => {
    expect(analyticsMedianPageViewsPerDay({ ...data, daily: [] })).toBeUndefined()
    expect(analyticsMedianPageViewsPerDay({ ...data, daily: [{ day: '2026-12-17', views: 0, seconds: 0 }] })).toBeUndefined()
  })
})
