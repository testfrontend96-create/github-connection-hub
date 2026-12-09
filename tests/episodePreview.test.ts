import { describe, expect, it } from 'bun:test'
import { episodeArtworkSource, episodePreview } from '../src/lib/episodePreview'

describe('single-episode animated preview', () => {
  it('keeps the cover until hover, plays on hover, and restores the cover after leaving', () => {
    expect(episodeArtworkSource('cover.webp', 'opening.webp', false)).toBe('cover.webp')
    expect(episodeArtworkSource('cover.webp', 'opening.webp', true)).toBe('opening.webp')
    expect(episodeArtworkSource('cover.webp', 'opening.webp', false)).toBe('cover.webp')
  })
  it('keeps the cover on hover while the preview is unavailable', () => {
    expect(episodeArtworkSource('cover.webp', undefined, true)).toBe('cover.webp')
  })
  it('uses an animated WebP for the mitochondrial peptides episode', () => {
    expect(episodePreview('how-top-athletes-and-ceos-hack-energy-with-mitochondrial-peptides')).toMatch(/\/mitochondrial-peptides-opening\.webp$/)
  })
  it('does not add animated previews to other episodes', () => {
    expect(episodePreview('stress-makes-you-fat')).toBeUndefined()
    expect(episodePreview(undefined)).toBeUndefined()
  })
})