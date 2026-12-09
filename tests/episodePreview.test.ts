import { describe, expect, it } from 'bun:test'
import { episodePreview } from '../src/lib/episodePreview'

describe('single-episode animated preview', () => {
  it('uses an animated WebP for the mitochondrial peptides episode', () => {
    expect(episodePreview('how-top-athletes-and-ceos-hack-energy-with-mitochondrial-peptides')).toMatch(/\/mitochondrial-peptides-opening\.webp$/)
  })
  it('does not add animated previews to other episodes', () => {
    expect(episodePreview('stress-makes-you-fat')).toBeUndefined()
    expect(episodePreview(undefined)).toBeUndefined()
  })
})