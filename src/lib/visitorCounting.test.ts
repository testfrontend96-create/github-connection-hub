import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { anonymousBrowserToken, recordAnonymousVisitor } from './visitorCounting'
import { recordBasicPageView } from './basicPageViews'
vi.mock('./topicPopularity', () => ({ popularityPath: (path: string) => path }))
const token = '12345678-1234-4234-8234-123456789012'
beforeEach(() => { localStorage.clear(); vi.stubGlobal('crypto', { randomUUID: vi.fn(() => token) }); vi.stubGlobal('navigator', { webdriver: false }); vi.stubGlobal('fetch', vi.fn(async () => ({ status: 204 }))) })
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })
describe('Anonymous Visitors', () => {
  it('keeps one token across pages and reload-equivalent calls without an answer', () => {
    expect(anonymousBrowserToken()).toBe(token)
    recordAnonymousVisitor('article', 'first', 'direct', false)
    recordAnonymousVisitor('episode', 'second', 'internal', false)
    const calls = vi.mocked(fetch).mock.calls
    expect(calls.map(call => JSON.parse(String(call[1]?.body)).visitor)).toEqual([token, token])
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1)
  })
  it('rotates the token after 90 days', () => {
    localStorage.setItem('hub:anonymous-browser', JSON.stringify({ token: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', at: Date.now() - 90 * 86400000 }))
    expect(anonymousBrowserToken()).toBe(token)
  })
  it.each(['refusal', 'DNT', 'GPC'])('does not store or send a token with %s', mode => {
    if (mode === 'refusal') localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'denied', at: Date.now() }))
    else vi.stubGlobal('navigator', mode === 'DNT' ? { doNotTrack: '1' } : { globalPrivacyControl: true })
    recordAnonymousVisitor('article', 'first', 'direct', false)
    expect(fetch).not.toHaveBeenCalled()
    expect(localStorage.getItem('hub:anonymous-browser')).toBeNull()
  })
  it('counts accepted visitors without duplicating basic page views', () => {
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', pathname: '/podcast', search: '' })
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'granted', at: Date.now() }))
    recordBasicPageView('/podcast', 'visitor-accepted')
    recordBasicPageView('/podcast', 'visitor-accepted')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body))).toMatchObject({ visitorOnly: true, visitor: token })
  })
})
