import { describe, expect, it } from 'vitest'
import { freshPageResponse } from './pageFreshness'

describe('latest page responses', () => {
  it.each(['text/html; charset=utf-8', 'application/json', 'application/x-tss'])('prevents reuse of %s responses', async type => {
    const response = freshPageResponse(new Response('latest', { headers: { 'content-type': type, 'cache-control': 'public, max-age=3600' } }))
    expect(response.headers.get('cache-control')).toBe('private, no-store, max-age=0')
    expect(response.headers.get('cdn-cache-control')).toBe('no-store')
    expect(await response.text()).toBe('latest')
  })
  it('keeps immutable picture and script caching without changing the response', () => {
    for (const type of ['image/webp', 'text/javascript', 'text/css']) {
      const original = new Response('asset', { headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' } })
      expect(freshPageResponse(original)).toBe(original)
    }
  })
})