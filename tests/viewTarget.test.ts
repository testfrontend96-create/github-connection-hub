import { describe, expect, it, test } from 'bun:test'
import { VIEW_REPEAT_MS, isLikelyBot, shouldCountView, viewTarget } from '../src/lib/viewTarget'

describe('view tracking', () => {
  it('counts the pages that were not tracked before', () => {
    expect(viewTarget('/')).toEqual({ kind: 'page', slug: 'home' })
    expect(viewTarget('/blog/')).toEqual({ kind: 'page', slug: 'blog' })
    expect(viewTarget('/reports?x=1')).toEqual({ kind: 'page', slug: 'reports' })
    expect(viewTarget('/knowledge/creatine')).toEqual({ kind: 'entity', slug: 'creatine' })
    expect(viewTarget('/biohackers/jane-doe')).toEqual({ kind: 'biohacker', slug: 'jane-doe' })
    expect(viewTarget('/topics/sleep')).toEqual({ kind: 'topic', slug: 'sleep' })
    expect(viewTarget('/interests/low-energy')).toEqual({ kind: 'problem', slug: 'low-energy' })
    expect(viewTarget('/problems/low-energy')).toBeNull()
  })
  it('leaves article, episode, admin and unknown pages to their own handling', () => {
    for (const p of ['/articles/a', '/podcast/ep-1', '/admin', '/about', '/search', '/nope', '/knowledge/Bad_Slug']) expect(viewTarget(p)).toBeNull()
  })
  it('filters out visitors that can be recognised as bots', () => {
    const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    expect(isLikelyBot(chrome, false)).toBe(false)
    expect(isLikelyBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe(false)
    expect(isLikelyBot(chrome, true)).toBe(true)
    expect(isLikelyBot('')).toBe(true)
    for (const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', chrome.replace('Chrome/', 'HeadlessChrome/'), 'python-requests/2.32', 'Mozilla/5.0 Chrome-Lighthouse', 'facebookexternalhit/1.1', 'curl/8.5.0'])
      expect(isLikelyBot(ua)).toBe(true)
  })
})

describe('repeat page views', () => {
  const now = 1_800_000_000_000
  test('a first visit to a page is counted', () => {
    expect(shouldCountView(null, now)).toBe(true)
  })
  test('a reload within 30 minutes is not counted again', () => {
    expect(shouldCountView(String(now - 29 * 60 * 1000), now)).toBe(false)
  })
  test('a return after 30 minutes is counted again', () => {
    expect(shouldCountView(String(now - VIEW_REPEAT_MS), now)).toBe(true)
  })
  test('an old or unreadable marker never blocks a view', () => {
    expect(shouldCountView('1', now)).toBe(true)
    expect(shouldCountView('x', now)).toBe(true)
  })
})
