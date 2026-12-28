import { describe, expect, it } from 'vitest'
import { analyticsTotalsForSection, sortAnalyticsSources, type AnalyticsData } from './analyticsData'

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
