import { describe, expect, it } from 'bun:test'
import { beginTrafficArrival, currentTrafficArrival, classifyTrafficArrival as classify, pageViewArrival, SOURCE_LABEL, TRAFFIC_SOURCES } from '../src/lib/trafficSource'
const url = 'https://www.biohackers.world/hub/blog'
describe('traffic source attribution', () => {
  it('identifies direct arrivals without inventing a source', () => { expect(classify(url, '')).toEqual({ source: 'direct', referrer: '' }) })
  it('recognizes search engines without collecting search queries', () => { expect(classify(url, 'https://www.google.com/search?q=private')).toEqual({ source: 'search', referrer: 'www.google.com' }) })
  it('recognizes social sites and short links', () => { expect(classify(url, 'https://l.instagram.com/')).toEqual({ source: 'social', referrer: 'l.instagram.com' }); expect(classify(url, 'https://t.co/abc').source).toBe('social') })
  it('records other referring sites without query strings', () => { expect(classify(url, 'https://example.org/path?email=private')).toEqual({ source: 'referral', referrer: 'example.org' }) })
  it('recognizes main-site navigation across www and root', () => { expect(classify(url, 'https://biohackers.world/blog?private=1')).toEqual({ source: 'internal', referrer: '/blog' }) })
  it('uses the actual previous Hub page on client navigation', () => { expect(classify(url, 'https://google.com/', '/hub/knowledge/zinc?q=secret')).toEqual({ source: 'internal', referrer: '/hub/knowledge/zinc' }) })
  it('recognizes campaign tags and search/social channels', () => { expect(classify(url + '?utm_source=newsletter', '').source).toBe('campaign'); expect(classify(url + '?utm_medium=organic', '').source).toBe('search'); expect(classify(url + '?utm_source=instagram', '').source).toBe('social') })
  it('does not match lookalike search or internal domains', () => { expect(classify(url, 'https://google.com.example.org/').source).toBe('referral'); expect(classify(url, 'https://fakebiohackers.world/').source).toBe('referral') })
  it('leaves malformed referrers unknown', () => { expect(classify(url, 'invalid')).toEqual({ source: 'unknown', referrer: '' }) })
  it('labels unknown and automated traffic separately', () => {
    expect(SOURCE_LABEL.unknown).toBe('Unknown')
    expect(SOURCE_LABEL.bot).toBe('Bots')
    expect(TRAFFIC_SOURCES).toContain('bot')
    const direct = { source: 'direct', referrer: '' } as const
    expect(pageViewArrival(direct, false)).toEqual(direct)
    expect(pageViewArrival(direct, true)).toEqual({ source: 'bot', referrer: '' })
  })
  it('preserves the browser mount when recording previous Hub pages', () => {
    const oldWindow = globalThis.window, oldDocument = globalThis.document
    try {
      globalThis.window = { location: { href: url, pathname: '/hub/blog' } } as any
      globalThis.document = { referrer: '' } as any
      beginTrafficArrival('/blog')
      globalThis.window.location = { href: 'https://www.biohackers.world/hub/biohackers', pathname: '/hub/biohackers' } as any
      beginTrafficArrival('/biohackers')
      expect(currentTrafficArrival()).toEqual({ source: 'internal', referrer: '/hub/blog' })
    } finally { globalThis.window = oldWindow; globalThis.document = oldDocument }
  })
})