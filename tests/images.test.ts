import { describe, expect, it } from 'bun:test'
import { editorPictureAttrs, editorPictureSaved, imageSrc, publicUploadUrl, sizeVariants, webpUrl } from '../src/lib/images'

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

describe('first image request under a mount (BHW-1170)', () => {
  const cover = '/__l5e/assets-v1/7462519e-8775-4d28-9472-0aa1b702a2e8/cover.webp'

  it('asks for managed WebP pictures at the mount first, on /hub and transitional /biohackinghub', () => {
    expect(imageSrc(cover, undefined, '/hub/')).toBe(`/hub${cover}`)
    expect(imageSrc(cover, 1600, '/hub')).toBe(`/hub${cover}`)
    expect(imageSrc(cover, 800, '/hub/articles/longevity-diet')).toBe(`/hub${cover}`)
    expect(imageSrc(cover, undefined, '/biohackinghub/blog')).toBe(`/biohackinghub${cover}`)
    expect(imageSrc('/assets/logo.svg', undefined, '/hub/podcast')).toBe('/hub/assets/logo.svg')
  })

  it('keeps the query and fragment, and never prefixes twice', () => {
    expect(imageSrc(`${cover}?v=2&crop=a%2Fb#top`, undefined, '/hub/')).toBe(`/hub${cover}?v=2&crop=a%2Fb#top`)
    expect(imageSrc(`/hub${cover}`, undefined, '/hub/')).toBe(`/hub${cover}`)
    expect(imageSrc(`/biohackinghub${cover}`, undefined, '/biohackinghub/')).toBe(`/biohackinghub${cover}`)
  })

  it('leaves the standalone root and draft previews as they were', () => {
    for (const here of ['/', '/blog', '/articles/longevity-diet', '/hub-other/page']) expect(imageSrc(cover, 800, here)).toBe(cover)
  })

  it('leaves optimizer, CDN and other external pictures untouched under a mount', () => {
    const png = '/__l5e/assets-v1/abc/cover.png'
    for (const here of ['/', '/hub/', '/biohackinghub/']) {
      expect(imageSrc(png, 800, here)).toBe(webpUrl(png, 800))
      expect(imageSrc('https://image.simplecastcdn.com/episode/cover.jpg', 800, here)).toBe(webpUrl('https://image.simplecastcdn.com/episode/cover.jpg', 800))
      expect(imageSrc('https://biohacking-hub.lovable.app/__l5e/assets-v1/abc/cover.webp', undefined, here)).toBe('https://biohacking-hub.lovable.app/__l5e/assets-v1/abc/cover.webp')
      expect(imageSrc('//cdn.example.com/photo.webp', undefined, here)).toBe('//cdn.example.com/photo.webp')
      expect(imageSrc('data:image/png;base64,AAAA', undefined, here)).toBe('data:image/png;base64,AAAA')
      expect(imageSrc('', undefined, here)).toBe('')
    }
  })

  it('shows editor pictures from the mount while saving the unprefixed address', () => {
    expect(editorPictureAttrs(cover, '/hub/admin')).toEqual({ src: `/hub${cover}`, 'data-src': cover })
    expect(editorPictureAttrs(cover, '/biohackinghub/admin')).toEqual({ src: `/biohackinghub${cover}`, 'data-src': cover })
    expect(editorPictureAttrs(cover, '/admin')).toEqual({ src: cover })
    expect(editorPictureAttrs('https://example.com/a.jpg', '/hub/admin')).toEqual({ src: 'https://example.com/a.jpg' })
    expect(editorPictureAttrs(null, '/hub/admin')).toEqual({})
    const el = (attrs: Record<string, string>) => ({ getAttribute: (n: string) => attrs[n] ?? null })
    expect(editorPictureSaved(el(editorPictureAttrs(cover, '/hub/admin')))).toBe(cover)
    expect(editorPictureSaved(el({ src: 'https://example.com/a.jpg' }))).toBe('https://example.com/a.jpg')
  })
})

describe('size variants for small screens', () => {
  it('offers smaller widths up to the cap, including for pictures that are already WebP', () => {
    const set = sizeVariants('/__l5e/assets-v1/abc/cover.webp', 800)
    expect(set?.split(', ').map(v => v.split(' ')[1])).toEqual(['320w', '480w', '640w', '800w'])
    expect(set).toContain('biohacking-hub.lovable.app%2F__l5e%2Fassets-v1%2Fabc%2Fcover.webp&output=webp&w=320&we 320w')
  })

  it('offers none for bundled or vector pictures', () => {
    expect(sizeVariants('/assets/cover.webp', 800)).toBeUndefined()
    expect(sizeVariants('https://example.com/logo.svg', 800)).toBeUndefined()
  })

  it('never forwards a signed upload link, and uses the unsigned address only once uploads are public', () => {
    const signed = 'https://cloud.example/storage/v1/object/sign/hub-media/article/photo.webp?token=private'
    expect(sizeVariants(signed, 800, false)).toBeUndefined()
    expect(publicUploadUrl(signed)).toBe('https://cloud.example/storage/v1/object/public/hub-media/article/photo.webp')
    const open = sizeVariants(signed, 800, true)
    expect(open).toContain('cloud.example%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fhub-media%2Farticle%2Fphoto.webp&output=webp&w=320&we 320w')
    expect(open).not.toContain('token')
    expect(publicUploadUrl('https://example.com/photo.jpg')).toBeNull()
  })
})
