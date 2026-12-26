import { describe, expect, it } from 'bun:test'
import { HUB_MOUNTS, HUB_PATH, LEGACY_HUB_PATH, hubBase, hubPath, mountForHost, setServerMount } from '../src/lib/hubAddress'

describe('Hub public address', () => {
  it('mounts the Hub at the canonical /hub address, with or without a trailing slash', () => {
    expect(HUB_PATH).toBe('/hub')
    expect(hubBase('/hub')).toBe('/hub')
    expect(hubBase('/hub/')).toBe('/hub')
    expect(hubBase('/hub/admin')).toBe('/hub')
    expect(hubBase('/hub/articles/longevity-diet')).toBe('/hub')
    expect(hubBase('/hub/podcast/your-energy-creates-your-results/')).toBe('/hub')
  })

  it('keeps the transitional /biohackinghub address working, separately from /hub', () => {
    expect(LEGACY_HUB_PATH).toBe('/biohackinghub')
    expect([...HUB_MOUNTS]).toEqual(['/hub', '/biohackinghub'])
    expect(hubBase('/biohackinghub')).toBe('/biohackinghub')
    expect(hubBase('/biohackinghub/')).toBe('/biohackinghub')
    expect(hubBase('/biohackinghub/podcast/test')).toBe('/biohackinghub')
    // No redirect between the two: links stay under the mount the visitor is on.
    expect(hubPath('/blog', '/biohackinghub/admin')).toBe('/biohackinghub/blog')
    expect(hubPath('/hub/blog', '/biohackinghub/')).toBe('/hub/blog')
  })

  it('keeps root-hosted previews and similarly named paths outside the mount', () => {
    expect(hubBase('/')).toBe('')
    expect(hubBase('/blog')).toBe('')
    expect(hubBase('/articles/longevity-diet')).toBe('')
    expect(hubBase('/podcast/your-energy-creates-your-results')).toBe('')
    expect(hubBase('/hub-other')).toBe('')
    expect(hubBase('/hubs/blog')).toBe('')
    expect(hubBase('/hubother/')).toBe('')
    expect(hubBase('/blog/hub')).toBe('')
    expect(hubBase('/biohackinghub-other')).toBe('')
    expect(hubPath('/blog', '/')).toBe('/blog')
    expect(hubPath('/articles/test', '/hub-other/page')).toBe('/articles/test')
    expect(hubPath('/favicon.webp', '/podcast/test')).toBe('/favicon.webp')
  })

  it('keeps native page links, editor previews and pictures inside the Hub', () => {
    for (const mount of HUB_MOUNTS) {
      const here = `${mount}/admin`
      expect(hubPath('/', here)).toBe(`${mount}/`)
      expect(hubPath('/', mount)).toBe(`${mount}/`)
      expect(hubPath('/articles/test', `${mount}/`)).toBe(`${mount}/articles/test`)
      expect(hubPath('/podcast/test', `${mount}/articles/other`)).toBe(`${mount}/podcast/test`)
      expect(hubPath('/favicon.webp', here)).toBe(`${mount}/favicon.webp`)
      expect(hubPath('/favicon-podcast.webp', `${mount}/podcast/test`)).toBe(`${mount}/favicon-podcast.webp`)
      expect(hubPath('/assets/logo.svg', here)).toBe(`${mount}/assets/logo.svg`)
      expect(hubPath('/__l5e/assets-v1/photo.webp', here)).toBe(`${mount}/__l5e/assets-v1/photo.webp`)
    }
  })

  it('passes the query and fragment through exactly as written', () => {
    const here = '/hub/admin'
    expect(hubPath('/articles/test?example=cover', here)).toBe('/hub/articles/test?example=cover')
    expect(hubPath('/articles/a%20b?preview=x%2Fy&q=a+b#faq-1', here)).toBe('/hub/articles/a%20b?preview=x%2Fy&q=a+b#faq-1')
    expect(hubPath('/knowledge-base?type=faq', '/')).toBe('/knowledge-base?type=faq')
    expect(hubPath('/hub?topic=sleep#top', here)).toBe('/hub?topic=sleep#top')
    expect(hubPath('/search?q=/hub/blog', here)).toBe('/hub/search?q=/hub/blog')
  })

  it('does not alter external destinations or double-prefix existing paths', () => {
    const here = '/hub/'
    expect(hubPath('https://www.biohackers.world/events', here)).toBe('https://www.biohackers.world/events')
    expect(hubPath('https://www.biohackers.world/blog/some-post/', here)).toBe('https://www.biohackers.world/blog/some-post/')
    expect(hubPath('//example.com/photo.webp', here)).toBe('//example.com/photo.webp')
    expect(hubPath('/hub/blog', here)).toBe('/hub/blog')
    expect(hubPath('/biohackinghub/blog', '/biohackinghub/')).toBe('/biohackinghub/blog')
    expect(hubPath('#highlights', here)).toBe('#highlights')
  })

  it('returns editors to the public Hub root after Google sign-in, then to the editor', () => {
    const origin = 'https://www.biohackers.world'
    // Admin.tsx: redirect_uri = origin + hubPath('/'), return marker = hubPath('/admin').
    expect(origin + hubPath('/', '/hub/admin')).toBe('https://www.biohackers.world/hub/')
    expect(origin + hubPath('/', '/hub/admin/articles')).toBe('https://www.biohackers.world/hub/')
    const saved = hubPath('/admin', '/hub/admin')
    expect(saved).toBe('/hub/admin')
    // main.tsx: back on the callback address, the marker must match again.
    expect(hubPath('/admin', '/hub/')).toBe(saved)
    expect(hubPath('/admin', '/hub')).toBe(saved)
    // Standalone host and draft previews keep returning to their own root.
    expect('https://biohacking-hub.lovable.app' + hubPath('/', '/admin')).toBe('https://biohacking-hub.lovable.app/')
    expect(hubPath('/admin', '/')).toBe('/admin')
  })
})

describe('Server-drawn pages', () => {
  it('writes /hub addresses on the public hosts and root addresses on previews', () => {
    expect(mountForHost('www.biohackers.world')).toBe('/hub')
    expect(mountForHost('biohackers.world')).toBe('/hub')
    expect(mountForHost('biohacking-hub.lovable.app')).toBe('/hub')
    expect(mountForHost('localhost:8080')).toBe('')
    expect(mountForHost('id-preview--1ecdcb91-c98a-46a8-8879-290f40a70b24.lovable.app')).toBe('')
  })

  it('prefixes links once with the mount of the page being drawn', () => {
    setServerMount('/hub')
    try {
      expect(hubBase()).toBe('/hub')
      expect(hubPath('/podcast')).toBe('/hub/podcast')
      expect(hubPath('/hub/podcast')).toBe('/hub/podcast')
      expect(hubPath('https://www.biohackers.world/events')).toBe('https://www.biohackers.world/events')
    } finally { setServerMount('') }
    expect(hubPath('/podcast')).toBe('/podcast')
  })
})
