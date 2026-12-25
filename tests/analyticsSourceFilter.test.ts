import { describe, expect, it } from 'bun:test'
import { analyticsSourceMatches, DEFAULT_ANALYTICS_SOURCE } from '../src/admin/analyticsData'

describe('Analytics traffic-source filtering', () => {
  it('defaults to every source except Bots', () => {
    expect(DEFAULT_ANALYTICS_SOURCE).toBe('people')
    for (const source of ['direct', 'search', 'internal', 'social', 'referral', 'campaign', 'unknown'] as const)
      expect(analyticsSourceMatches(source, DEFAULT_ANALYTICS_SOURCE)).toBe(true)
    expect(analyticsSourceMatches('bot', DEFAULT_ANALYTICS_SOURCE)).toBe(false)
  })

  it('can include all traffic or isolate one source including Bots', () => {
    expect(analyticsSourceMatches('bot', '')).toBe(true)
    expect(analyticsSourceMatches('direct', '')).toBe(true)
    expect(analyticsSourceMatches('bot', 'bot')).toBe(true)
    expect(analyticsSourceMatches('direct', 'bot')).toBe(false)
    expect(analyticsSourceMatches('direct', 'direct')).toBe(true)
    expect(analyticsSourceMatches('bot', 'direct')).toBe(false)
  })
})
