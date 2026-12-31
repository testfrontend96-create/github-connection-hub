import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('https://hub.example/') }))
import { readSavedContent } from './savedContent.server'
const data = { rows: [], features: [], settings: {}, popular: {} }
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
describe('server cache boundary', () => {
  function setup() {
    vi.stubEnv('SUPABASE_URL', 'https://content.example')
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify(data)))
    vi.stubGlobal('fetch', fetcher)
    let saved: Response | undefined
    const cache = { match: vi.fn(async () => saved?.clone()), put: vi.fn(async (_key: Request, response: Response) => { saved = response.clone() }) }
    vi.stubGlobal('caches', { default: cache })
    return { fetcher, cache }
  }
  it('serves subsequent public loads from the location copy using anonymous credentials', async () => {
    const { fetcher, cache } = setup()
    expect(await readSavedContent(true)).toEqual({ data })
    expect(await readSavedContent(true)).toEqual({ data })
    expect(fetcher).toHaveBeenCalledTimes(1)
    const init = fetcher.mock.calls[0]?.[1] as RequestInit | undefined
    expect(new Headers(init?.headers).get('authorization')).toBeNull()
    expect(cache.put).toHaveBeenCalledTimes(1)
  })
  it('does not read or write the public cache for full Admin loads', async () => {
    const { fetcher, cache } = setup()
    await readSavedContent(false); await readSavedContent(false)
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(cache.match).not.toHaveBeenCalled()
    expect(cache.put).not.toHaveBeenCalled()
  })
  it('fetches fresh in preview without an edge cache', async () => {
    const { fetcher } = setup(); vi.stubGlobal('caches', undefined)
    await readSavedContent(true); await readSavedContent(true)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})