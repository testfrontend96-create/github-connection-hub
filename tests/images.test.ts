import { describe, expect, it } from 'bun:test'
import { webpUrl } from '../src/lib/images'

describe('WebP artwork', () => {
  it('converts public remote raster pictures to WebP', () => {
    const result = webpUrl('https://www.biohackers.world/wp-content/uploads/photo.jpg')
    expect(result).toBe('https://images.weserv.nl/?url=www.biohackers.world%2Fwp-content%2Fuploads%2Fphoto.jpg&output=webp')
  })

  it('preserves query strings needed by public artwork', () => {
    const result = webpUrl('https://images.example.com/photo.png?version=2')
    expect(result).toContain('photo.png%3Fversion%3D2')
    expect(result).toContain('output=webp')
  })

  it('reuses the same 800px WebP proxy address for unchanged episode artwork', () => {
    const source = 'https://image.simplecastcdn.com/episode/cover.jpg'
    const expected = 'https://images.weserv.nl/?url=image.simplecastcdn.com%2Fepisode%2Fcover.jpg&output=webp&w=800&we'
    expect(webpUrl(source, 800)).toBe(expected)
    expect(webpUrl(source, 800)).toBe(expected)
  })

  it('requests a different cached WebP when the artwork source changes', () => {
    const before = webpUrl('https://image.simplecastcdn.com/episode/cover.jpg?version=1', 800)
    const after = webpUrl('https://image.simplecastcdn.com/episode/cover.jpg?version=2', 800)
    expect(after).not.toBe(before)
    expect(after).toContain('cover.jpg%3Fversion%3D2&output=webp&w=800&we')
  })

  it('uses the public site origin for uploaded asset pointers', () => {
    const result = webpUrl('/__l5e/assets-v1/abc/cover.png')
    expect(result).toContain('biohacking-hub.lovable.app%2F__l5e%2Fassets-v1%2Fabc%2Fcover.png')
    expect(result).toContain('output=webp')
  })

  it('leaves existing WebP, vector and bundled pictures direct', () => {
    expect(webpUrl('/assets/cover.webp')).toBe('/assets/cover.webp')
    expect(webpUrl('/assets/logo.svg')).toBe('/assets/logo.svg')
    expect(webpUrl('/assets/bundled-Cw123.png')).toBe('/assets/bundled-Cw123.png')
  })

  it('never forwards signed upload credentials', () => {
    const source = 'https://example.com/storage/v1/object/sign/hub-media/photo.jpg?token=private'
    expect(webpUrl(source)).toBe(source)
  })
})
