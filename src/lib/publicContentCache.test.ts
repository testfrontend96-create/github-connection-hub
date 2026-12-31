import { describe, expect, it, vi } from 'vitest'
import { cachedPublicContent, PUBLIC_CONTENT_MAX_AGE_MS, type ContentCache } from './publicContentCache'

const content = (title: string) => ({ rows: [{ data: { title } }], features: [], settings: {}, popular: {} })
const key = 'https://hub.example/__hub-cache/published-light-v1'
function memoryCache() {
  let response: Response | undefined
  return {
    match: vi.fn(async () => response?.clone()),
    put: vi.fn(async (_request: RequestInfo | URL, value: Response) => { response = value.clone() }),
  } as ContentCache & { put: ReturnType<typeof vi.fn> }
}
describe('short-lived public copy', () => {
  it('reuses a successful public answer without another database call', async () => {
    const cache = memoryCache(); const read = vi.fn(async () => content('First'))
    await cachedPublicContent({ cache, key, read, now: () => 1000 })
    expect(await cachedPublicContent({ cache, key, read, now: () => 14999 })).toEqual(content('First'))
    expect(read).toHaveBeenCalledTimes(1)
  })
  it('fetches the latest title at exactly 15 seconds, never serving stale on failure', async () => {
    const cache = memoryCache(); const read = vi.fn(async () => content('First'))
    await cachedPublicContent({ cache, key, read, now: () => 1000 })
    read.mockResolvedValue(content('Latest'))
    expect(PUBLIC_CONTENT_MAX_AGE_MS).toBe(15000)
    expect(await cachedPublicContent({ cache, key, read, now: () => 16000 })).toEqual(content('Latest'))
    read.mockRejectedValue(new Error('Offline'))
    await expect(cachedPublicContent({ cache, key, read, now: () => 31000 })).rejects.toThrow('Offline')
  })
  it('works without a cache and survives cache outages', async () => {
    const read = vi.fn(async () => content('Fresh'))
    expect(await cachedPublicContent({ key, read })).toEqual(content('Fresh'))
    const cache = { match: vi.fn().mockRejectedValue(new Error('Unavailable')), put: vi.fn().mockRejectedValue(new Error('Full')) }
    expect(await cachedPublicContent({ cache, key, read })).toEqual(content('Fresh'))
    expect(read).toHaveBeenCalledTimes(2)
  })
  it('does not store errors or answers that exceeded the expiry while loading', async () => {
    const cache = memoryCache()
    await cachedPublicContent({ cache, key, read: async () => ({ message: 'Error' }) })
    let time = 1000
    await cachedPublicContent({ cache, key, now: () => time, read: async () => { time = 16000; return content('Late') } })
    expect(cache.put).not.toHaveBeenCalled()
  })
})