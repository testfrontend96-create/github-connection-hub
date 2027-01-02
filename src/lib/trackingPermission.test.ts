import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ choice: null as string | null, listeners: new Set<() => void>(), rpc: vi.fn(), insert: vi.fn() }))
vi.mock('./consent', () => ({ readChoice: () => state.choice, onConsentChange: (listener: () => void) => {
  state.listeners.add(listener); return () => { state.listeners.delete(listener) }
} }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { rpc: state.rpc, from: () => ({ insert: state.insert }) } }))
vi.mock('./visitorCounting', () => ({ recordAnonymousVisitor: vi.fn() }))
vi.mock('./data', () => ({ A: {}, E: {}, EP: {}, H: {}, PR: {}, T: {} }))
vi.mock('./topicPopularity', () => ({ popularityPath: (path: string) => path }))
import { trackFaqOpen } from './faqTracking'
import { trackSocialOpen } from './socialTracking'
import { trackInstagramOpen } from './instagramTracking'
import { trackPageTime } from './pageTime'
import { anonymousTrafficSource, beginTrafficArrival, currentTrafficArrival, currentVisit, resetTrafficArrival } from './trafficSource'
import { recordView } from './viewRecorder'
import { recordBasicPageView } from './basicPageViews'
import { anonymousTrafficEndpoint } from './anonymousTraffic'

describe('Hub tracking permission', () => {
  const fetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => ({ ok: true }))
  beforeEach(() => {
    state.choice = null; state.listeners.clear(); state.rpc.mockReset().mockResolvedValue({}); state.insert.mockReset().mockResolvedValue({})
    fetch.mockClear(); vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', pathname: '/podcast', search: '', href: 'https://www.biohackers.world/podcast' })
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Chrome/131.0', webdriver: false })
    vi.stubGlobal('crypto', { randomUUID: () => 'test-visit' })
    resetTrafficArrival()
    sessionStorage.clear(); vi.useFakeTimers()
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); sessionStorage.clear() })
  it.each([null, 'denied'])('sends only anonymous time, not actions, attribution or identifiers when choice is %s', choice => {
    state.choice = choice
    beginTrafficArrival('/podcast')
    expect(currentVisit()).toBe('')
    expect(currentTrafficArrival()).toEqual({ source: 'unknown', referrer: '' })
    trackFaqOpen('What is biohacking?'); trackSocialOpen('instagram'); trackInstagramOpen('DhEJD5rE2aE')
    recordView({ kind: 'page', slug: 'podcast', source: 'direct', referrer: '', visit: 'test', automated: false, agent: 'Chrome' })
    const stop = trackPageTime('/podcast'); vi.advanceTimersByTime(10000); stop()
    expect(state.rpc).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledTimes(1); expect(sessionStorage.length).toBe(0)
    const options = fetch.mock.calls[0]?.[1]
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' })
    expect(JSON.parse(String(options?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _seconds: 10, _source: 'direct', automated: false })
    expect(state.insert).not.toHaveBeenCalled()
  })
  it('counts only the page and kind without cookies, referrer or visitor identifiers', () => {
    beginTrafficArrival('/podcast')
    recordBasicPageView('/podcast', 'basic-one'); recordBasicPageView('/podcast', 'basic-one')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0]?.[0]).toBe('https://biohacking-hub.lovable.app/api/anonymous-traffic')
    const options = fetch.mock.calls[0]?.[1] as RequestInit | undefined
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=UTF-8' } })
    expect(JSON.parse(String(options?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _source: 'direct', automated: false })
    expect(sessionStorage.length).toBe(0)
  })
  it('routes proxied main-site visits directly to the Hub origin and keeps local hosts same-origin', () => {
    expect(anonymousTrafficEndpoint('www.biohackers.world')).toBe('https://biohacking-hub.lovable.app/api/anonymous-traffic')
    expect(anonymousTrafficEndpoint('biohackers.world')).toBe('https://biohacking-hub.lovable.app/api/anonymous-traffic')
    expect(anonymousTrafficEndpoint('biohacking-hub.lovable.app')).toBe('/api/anonymous-traffic')
  })
  it('does not mix basic totals with accepted visits or count private pages', () => {
    state.choice = 'granted'; recordBasicPageView('/podcast', 'accepted')
    state.choice = null; recordBasicPageView('/admin', 'private')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('counts new deliberate actions after acceptance, never replays blocked ones', () => {
    trackFaqOpen('Blocked question'); trackSocialOpen('instagram')
    state.choice = 'granted'; state.listeners.forEach(listener => listener())
    expect(state.rpc).not.toHaveBeenCalled()
    trackFaqOpen('New question'); trackSocialOpen('instagram'); trackInstagramOpen('DhEJD5rE2aE')
    expect(state.rpc).toHaveBeenCalledTimes(3)
    expect(state.rpc.mock.calls[0]?.[1]).toMatchObject({ _question: 'New question' })
  })
  it('stops attributed reports on withdrawal and switches to anonymous time', () => {
    state.choice = 'granted'
    const stop = trackPageTime('/podcast')
    vi.advanceTimersByTime(4000)
    expect(fetch).toHaveBeenCalled()
    fetch.mockClear(); state.choice = 'denied'; state.listeners.forEach(listener => listener())
    vi.advanceTimersByTime(10000); stop()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _seconds: 10, _source: 'unknown', automated: false })
  })
  it('reports one anonymous duration even when pagehide and cleanup both happen', () => {
    const stop = trackPageTime('/podcast')
    vi.advanceTimersByTime(8000)
    window.dispatchEvent(new Event('pagehide')); stop()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _seconds: 8, _source: 'unknown', automated: false })
  })
  it('caps anonymous time at 30 minutes without creating a visitor ID', () => {
    const uuid = vi.fn(() => 'should-not-be-used')
    vi.stubGlobal('crypto', { randomUUID: uuid })
    const stop = trackPageTime('/podcast')
    vi.advanceTimersByTime(2000000); stop()
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _seconds: 1800, _source: 'unknown', automated: false })
    expect(uuid).not.toHaveBeenCalled()
  })
  it.each([
    ['https://www.google.com/search?q=health', '', 'search'],
    ['https://www.instagram.com/', '', 'social'],
    ['https://example.org/story', '', 'referral'],
    ['', '?utm_source=newsletter', 'campaign'],
    ['', '', 'direct'],
  ])('records source from %s without sending the referring address or an ID', (referrer, search, source) => {
    const from = vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer)
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', pathname: '/podcast', search, href: `https://www.biohackers.world/podcast${search}` })
    const uuid = vi.fn()
    vi.stubGlobal('crypto', { randomUUID: uuid })
    beginTrafficArrival('/podcast')
    recordBasicPageView('/podcast', `source-${source}`)
    const stop = trackPageTime('/podcast'); vi.advanceTimersByTime(10000); stop()
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _source: source, automated: false })
    expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toEqual({ _kind: 'page', _slug: 'podcast', _seconds: 10, _source: source, automated: false })
    expect(currentVisit()).toBe(''); expect(uuid).not.toHaveBeenCalled()
    from.mockRestore()
  })
  it('keeps reading time with its arrival source after navigation', () => {
    const from = vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://www.google.com/')
    beginTrafficArrival('/podcast')
    const stop = trackPageTime('/podcast'); vi.advanceTimersByTime(10000)
    vi.stubGlobal('location', { pathname: '/blog', href: 'https://www.biohackers.world/blog' })
    beginTrafficArrival('/blog')
    expect(anonymousTrafficSource()).toBe('internal')
    stop()
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toMatchObject({ _source: 'search' })
    from.mockRestore()
  })
  it('does not report background-tab time', () => {
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    const stop = trackPageTime('/podcast')
    vi.advanceTimersByTime(10000); stop()
    expect(fetch).not.toHaveBeenCalled()
    hidden.mockRestore()
  })
  it('never sends anonymous time from private pages or editor previews', () => {
    const stop = trackPageTime('/admin'); vi.advanceTimersByTime(10000); stop()
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '?preview=abc' })
    const preview = trackPageTime('/podcast'); vi.advanceTimersByTime(10000); preview()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('does not use the detailed-save fallback after withdrawal', async () => {
    state.choice = 'granted'; fetch.mockResolvedValueOnce({ ok: false })
    recordView({ kind: 'page', slug: 'podcast', source: 'direct', referrer: '', visit: 'test', automated: false, agent: 'Chrome' })
    state.choice = 'denied'; await Promise.resolve(); await Promise.resolve()
    expect(state.insert).not.toHaveBeenCalled()
  })
})