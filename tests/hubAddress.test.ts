import { describe, expect, it } from 'bun:test'
import { HUB_PATH, hubBase, hubPath } from '../src/lib/hubAddress'

describe('Hub public address', () => {
  it('mounts the homepage at the requested /biohackinghub address', () => {
    expect(HUB_PATH).toBe('/biohackinghub')
    expect(hubBase('/biohackinghub')).toBe('/biohackinghub')
    expect(hubBase('/biohackinghub/')).toBe('/biohackinghub')
    expect(hubBase('/biohackinghub/podcast/test')).toBe('/biohackinghub')
  })

  it('keeps root-hosted previews and similarly named paths outside the mount', () => {
    expect(hubBase('/')).toBe('')
    expect(hubBase('/blog')).toBe('')
    expect(hubBase('/biohackinghub-other')).toBe('')
    expect(hubPath('/blog', '/')).toBe('/blog')
  })

  it('keeps native page links, editor previews and pictures inside the Hub', () => {
    const here = '/biohackinghub/admin'
    expect(hubPath('/', here)).toBe('/biohackinghub/')
    expect(hubPath('/articles/test?example=cover', here)).toBe('/biohackinghub/articles/test?example=cover')
    expect(hubPath('/favicon.webp', here)).toBe('/biohackinghub/favicon.webp')
    expect(hubPath('/__l5e/assets-v1/photo.webp', here)).toBe('/biohackinghub/__l5e/assets-v1/photo.webp')
  })

  it('does not alter external destinations or double-prefix existing paths', () => {
    const here = '/biohackinghub/'
    expect(hubPath('https://www.biohackers.world/events', here)).toBe('https://www.biohackers.world/events')
    expect(hubPath('//example.com/photo.webp', here)).toBe('//example.com/photo.webp')
    expect(hubPath('/biohackinghub/blog', here)).toBe('/biohackinghub/blog')
    expect(hubPath('#highlights', here)).toBe('#highlights')
  })
})