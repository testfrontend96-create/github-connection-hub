import { describe, expect, it } from 'vitest'
import { sortAnalyticsSources } from './analyticsData'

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
