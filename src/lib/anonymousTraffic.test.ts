import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendAnonymousTraffic } from './anonymousTraffic'

const bodies = (fetch: ReturnType<typeof vi.fn>) => fetch.mock.calls.map(call => JSON.parse(String(call[1]?.body)))
const settle = () => new Promise(resolve => setTimeout(resolve, 0))
afterEach(() => vi.unstubAllGlobals())

describe('Traffic Log details from the browser', () => {
  it('sends nothing beyond the count while the log is off', async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => ({ status: 204 }))
    vi.stubGlobal('fetch', fetch)
    sendAnonymousTraffic({ _kind: 'page', _slug: 'blog', _source: 'direct' })
    await settle()
    sendAnonymousTraffic({ _kind: 'page', _slug: 'blog', _source: 'direct', _seconds: 12 })
    expect(bodies(fetch)).toEqual([
      { _kind: 'page', _slug: 'blog', _source: 'direct', automated: false },
      { _kind: 'page', _slug: 'blog', _source: 'direct', _seconds: 12, automated: false },
    ])
  })
  it('follows with page details and matches reading time once the server says the log is on', async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => ({ status: 200, json: async () => ({ log: true }) }))
    vi.stubGlobal('fetch', fetch)
    sendAnonymousTraffic({ _kind: 'page', _slug: 'podcast', _source: 'search' })
    await settle()
    sendAnonymousTraffic({ _kind: 'page', _slug: 'podcast', _source: 'search', _seconds: 30 })
    const [view, detail, time] = bodies(fetch)
    expect(view).toEqual({ _kind: 'page', _slug: 'podcast', _source: 'search', automated: false })
    expect(detail.detail.view).toMatch(/^[0-9a-f-]{36}$/)
    expect(detail.detail.path).toBe(location.pathname + location.search)
    expect(detail._seconds).toBeUndefined()
    expect(time).toMatchObject({ _seconds: 30, detail: { view: detail.detail.view } })
  })
})
