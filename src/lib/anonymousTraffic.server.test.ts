import { describe, expect, it, vi } from 'vitest'
import { recordAnonymousTraffic } from './anonymousTraffic.server'

const chrome = 'Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'
const payload = { _kind: 'page', _slug: 'blog', _source: 'direct', automated: false }
function request(body: unknown = payload, agent = chrome, language = 'en-US', origin = 'https://www.biohackers.world', contentType = 'text/plain;charset=UTF-8') {
  return new Request('https://biohacking-hub.lovable.app/api/anonymous-traffic', {
    method: 'POST', headers: { 'Content-Type': contentType, 'User-Agent': agent, 'Accept-Language': language, Origin: origin },
    body: JSON.stringify(body),
  })
}
describe('Anonymous bot filtering', () => {
  it.each(['Googlebot/2.1', 'GPTBot/1.0', 'facebookexternalhit/1.1', 'HeadlessChrome/131', 'python-requests/2.32'])('counts %s under Bots without saving its agent', async agent => {
    const count = vi.fn().mockResolvedValue({ error: null })
    const res = await recordAnonymousTraffic(request(payload, agent), count)
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://www.biohackers.world')
    expect(count).toHaveBeenCalledWith('count_basic_page_view', { _kind: 'page', _slug: 'blog', _source: 'bot' })
  })
  it('honors browser automation even with a normal agent', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, automated: true }), count)
    expect(count.mock.calls[0]?.[1]).toEqual({ _kind: 'page', _slug: 'blog', _source: 'bot' })
  })
  it.each(['direct', 'search', 'internal', 'social', 'referral', 'campaign', 'unknown'])('retains a real browser’s %s source', async source => {
    const count = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, _source: source }), count)
    expect(count.mock.calls[0]?.[1]).toEqual({ _kind: 'page', _slug: 'blog', _source: source })
  })
  it('counts an ordinary-looking browser under Bots when it arrived on an old-site filter link', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, legacy: true }), count)
    expect(count.mock.calls[0]?.[1]).toEqual({ _kind: 'page', _slug: 'blog', _source: 'bot' })
    await recordAnonymousTraffic(request({ ...payload, legacy: true, _seconds: 12 }), count)
    expect(count.mock.calls[1]).toEqual(['count_basic_page_time', { _kind: 'page', _slug: 'blog', _source: 'bot', _seconds: 12 }])
  })
  it('does not classify people using Instagram’s in-app browser as bots', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request(payload, `${chrome} Instagram 361.0`), count)
    expect(count.mock.calls[0]?.[1]?._source).toBe('direct')
  })
  it('checks anonymous reading time using the same category, without storing identifiers', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, _seconds: 10 }, 'GPTBot/1.0'), count)
    expect(count).toHaveBeenCalledWith('count_basic_page_time', { _kind: 'page', _slug: 'blog', _source: 'bot', _seconds: 10 })
  })
  it.each([{ ...payload, visit: 'private-id' }, { ...payload, agent: chrome }, { ...payload, _slug: 'admin' }, { ...payload, _slug: 'about' }, { ...payload, _slug: 'search' }, { ...payload, _source: 'fake' }, { ...payload, _seconds: 1801 }])('rejects invalid or identifying input', async body => {
    const count = vi.fn()
    expect((await recordAnonymousTraffic(request(body), count)).status).toBe(400)
    expect(count).not.toHaveBeenCalled()
  })
  it('refuses cross-site browser submissions', async () => {
    const count = vi.fn()
    const res = await recordAnonymousTraffic(request(payload, chrome, 'en-US', 'https://example.org'), count)
    expect(res.status).toBe(403)
    expect(res.headers.get('access-control-allow-origin')).toBeNull()
    expect(count).not.toHaveBeenCalled()
  })
  it('answers CORS preflight for www.biohackers.world and blocks other origins', async () => {
    const count = vi.fn()
    const ok = await recordAnonymousTraffic(new Request('https://biohacking-hub.lovable.app/api/anonymous-traffic', {
      method: 'OPTIONS', headers: { Origin: 'https://www.biohackers.world' },
    }), count)
    expect(ok.status).toBe(204)
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://www.biohackers.world')
    expect(ok.headers.get('access-control-allow-methods')).toBe('POST, OPTIONS')
    const blocked = await recordAnonymousTraffic(new Request('https://biohacking-hub.lovable.app/api/anonymous-traffic', {
      method: 'OPTIONS', headers: { Origin: 'https://example.org' },
    }), count)
    expect(blocked.status).toBe(403)
    expect(count).not.toHaveBeenCalled()
  })
  it('still accepts application/json payloads', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    const res = await recordAnonymousTraffic(request(payload, chrome, 'en-US', 'https://biohacking-hub.lovable.app', 'application/json'), count)
    expect(res.status).toBe(204)
    expect(count).toHaveBeenCalledWith('count_basic_page_view', { _kind: 'page', _slug: 'blog', _source: 'direct' })
  })
  it('reports failures without exposing stored data or retrying unchecked counters', async () => {
    const count = vi.fn().mockResolvedValue({ error: 'unavailable' })
    const result = await recordAnonymousTraffic(request(), count)
    expect(result.status).toBe(503)
    expect(await result.text()).toBe('')
    expect(count).toHaveBeenCalledTimes(1)
  })
})
describe('Temporary Traffic Log', () => {
  const view = '3f0c2a6e-8a1b-4c7d-9e2f-1a2b3c4d5e6f'
  const detail = { view, path: '/blog?q=sleep', referrer: 'https://news.example/post', screen: '1440x900', timezone: 'America/Los_Angeles' }
  const logger = (on = true) => ({ active: vi.fn().mockResolvedValue(on), view: vi.fn().mockResolvedValue({ error: null }), time: vi.fn().mockResolvedValue({ error: null }) })
  it('hands the view’s details to the log only, never to the counters', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    const log = logger()
    const req = request({ ...payload, detail })
    req.headers.set('cf-connecting-ip', '203.0.113.9')
    req.headers.set('cookie', 'secret=1')
    expect((await recordAnonymousTraffic(req, count, log)).status).toBe(204)
    expect(count).not.toHaveBeenCalled()
    const row = log.view.mock.calls[0]?.[0]
    expect(row).toMatchObject({ view_id: view, kind: 'page', slug: 'blog', path: '/blog?q=sleep', source: 'direct', claimed_source: 'direct', bot_reason: null, ip: '203.0.113.9', user_agent: chrome, accept_language: 'en-US', screen: '1440x900' })
    expect(row.headers).not.toHaveProperty('cookie')
  })
  it('logs an old-site filter link under Bots with its own reason', async () => {
    const log = logger()
    await recordAnonymousTraffic(request({ ...payload, legacy: true, detail }), vi.fn().mockResolvedValue({ error: null }), log)
    expect(log.view.mock.calls[0]?.[0]).toMatchObject({ source: 'bot', bot_reason: 'legacy_link', claimed_source: 'direct' })
  })
  it('logs a crawler under Bots with the reason and the source it reported', async () => {
    const log = logger()
    await recordAnonymousTraffic(request({ ...payload, _source: 'internal', detail }, 'GPTBot/1.0'), vi.fn().mockResolvedValue({ error: null }), log)
    expect(log.view.mock.calls[0]?.[0]).toMatchObject({ source: 'bot', bot_reason: 'known_bot', claimed_source: 'internal' })
  })
  it('matches reading time to its view', async () => {
    const log = logger()
    await recordAnonymousTraffic(request({ ...payload, _seconds: 42, detail: { view } }), vi.fn().mockResolvedValue({ error: null }), log)
    expect(log.time).toHaveBeenCalledWith(view, 42)
    expect(log.view).not.toHaveBeenCalled()
  })
  it('asks the browser for details only while the log is on', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    const on = await recordAnonymousTraffic(request(), count, logger(true))
    expect(on.status).toBe(200)
    expect(await on.json()).toEqual({ log: true })
    expect((await recordAnonymousTraffic(request(), count, logger(false))).status).toBe(204)
    expect(count).toHaveBeenCalledTimes(2)
  })
  it('still counts the view when the log fails', async () => {
    const count = vi.fn().mockResolvedValue({ error: null })
    const log = { active: vi.fn().mockRejectedValue(new Error('down')), view: vi.fn(), time: vi.fn() }
    expect((await recordAnonymousTraffic(request(), count, log)).status).toBe(204)
    expect(count).toHaveBeenCalledTimes(1)
  })
  it('refuses details it does not expect', async () => {
    const log = logger()
    expect((await recordAnonymousTraffic(request({ ...payload, detail: { ...detail, email: 'a@b.co' } }), vi.fn(), log)).status).toBe(400)
    expect(log.view).not.toHaveBeenCalled()
  })
})

describe('Visitor-only reports', () => {
  const visitor = '12345678-1234-4234-8234-123456789012'
  it('records membership without incrementing page views or logging a page history', async () => {
    const count = vi.fn()
    const visitors = vi.fn().mockResolvedValue({ error: null })
    const res = await recordAnonymousTraffic(request({ ...payload, visitorOnly: true, visitor, _kind: 'article', _slug: 'first' }), count, undefined, visitors)
    expect(res.status).toBe(204)
    expect(visitors).toHaveBeenCalledWith(visitor, 'article', 'direct')
    expect(count).not.toHaveBeenCalled()
  })
  it.each([['page', 'home', 'hub'], ['topic', 'sleep', 'entity'], ['problem', 'sleep-better', 'hub'], ['page', 'biohackers', 'page']])('groups %s/%s as %s', async (kind, slug, section) => {
    const visitors = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, visitorOnly: true, visitor, _kind: kind, _slug: slug }), vi.fn(), undefined, visitors)
    expect(visitors).toHaveBeenCalledWith(visitor, section, 'direct')
  })
  it('keeps known crawler membership in Bots', async () => {
    const visitors = vi.fn().mockResolvedValue({ error: null })
    await recordAnonymousTraffic(request({ ...payload, visitorOnly: true, visitor }, 'Googlebot/2.1'), vi.fn(), undefined, visitors)
    expect(visitors).toHaveBeenCalledWith(visitor, 'page', 'bot')
  })
  it('rejects visitor-only reports missing a valid token', async () => {
    const visitors = vi.fn()
    expect((await recordAnonymousTraffic(request({ ...payload, visitorOnly: true }), vi.fn(), undefined, visitors)).status).toBe(400)
    expect(visitors).not.toHaveBeenCalled()
  })
})
