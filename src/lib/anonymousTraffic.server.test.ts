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