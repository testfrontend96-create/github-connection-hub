import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('./savedContent', async () => {
  const { supabase } = await import('../integrations/supabase/client')
  return { readSavedContent: (light: boolean) => supabase.rpc('hub_page_content', { _light: light }) }
})
const state = vi.hoisted(() => ({ title: 'First published title', image: '/first.webp', reads: 0 }))
vi.mock('../integrations/supabase/client', () => ({ supabase: {
  rpc: async (name: string) => {
    if (name !== 'hub_page_content') return { data: [] }
    state.reads += 1
    return { data: {
      rows: [{ kind: 'article', slug: 'story', visible: true, deleted: false, sort: null, data: { title: state.title, image: state.image } }],
      features: [], settings: {}, popular: { article: ['story'], episode: [], social: [] },
    } }
  },
  functions: { invoke: async (name: string) => ({ data: name === 'podcast-feed' ? { episodes: [{ title: 'Episode' }] } : { links: {} } }) },
} }))
import { currentContent, loadRemote, loadServerContent } from './remote'
import { REMOTE_CACHE_KEY } from './remoteCache'

describe('fresh content on reload', () => {
  beforeEach(() => {
    state.title = 'First published title'; state.image = '/first.webp'; state.reads = 0
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')))
  })
  afterEach(() => { localStorage.clear(); vi.unstubAllGlobals() })
  it('reads newer published title and picture on consecutive document loads without waiting a minute', async () => {
    const before = await loadServerContent()
    state.title = 'Latest published title'; state.image = '/latest.webp'
    const after = await loadServerContent()
    expect(before.rows[0]?.data['title']).toBe('First published title')
    expect(after.rows[0]?.data['title']).toBe('Latest published title')
    expect(after.rows[0]?.data['image']).toBe('/latest.webp')
    expect(state.reads).toBe(2)
  })
  it('draws a page from one database answer and leaves the Apple lookup to the browser', async () => {
    vi.stubGlobal('window', undefined)
    const content = await loadServerContent()
    expect(state.reads).toBe(1)
    expect(content.popular['article']).toEqual(['story'])
    expect(fetch).not.toHaveBeenCalled()
  })
  it('removes old browser snapshots and starts from the published content instead', async () => {
    localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify({ at: Date.now(), content: { rows: [{ data: { title: 'Outdated saved title' } }] } }))
    await loadRemote()
    expect(localStorage.getItem(REMOTE_CACHE_KEY)).toBeNull()
    expect(currentContent().rows[0]?.data['title']).toBe('First published title')
    expect(state.reads).toBe(1)
  })
  it('keeps the content in use when the editor preview swaps this file for a changed copy', async () => {
    await loadRemote()
    vi.resetModules()
    const swapped = await import('./remote')
    expect(swapped.currentContent().rows[0]?.data['title']).toBe('First published title')
  })
})