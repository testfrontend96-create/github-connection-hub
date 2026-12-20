import { describe, expect, it } from 'vitest'
import { popularSections } from '../src/admin/popularSections'

describe('Hero popularity lists', () => {
  it('activates only Blog posts for a Popular Lead story', () => {
    expect(popularSections([{ slot: 'lead', mode: 'popular' }])).toEqual({ article: true, episode: false })
  })
  it('activates only Blog posts for a Popular Blog card', () => {
    expect(popularSections([{ slot: 'blog', mode: 'popular' }])).toEqual({ article: true, episode: false })
  })
  it('activates only Podcast episodes for a Popular Podcast card', () => {
    expect(popularSections([{ slot: 'podcast', mode: 'popular' }])).toEqual({ article: false, episode: true })
  })
  it('allows both lists to be active from matching cards', () => {
    expect(popularSections([{ slot: 'lead', mode: 'popular' }, { slot: 'podcast', mode: 'popular' }])).toEqual({ article: true, episode: true })
  })
  it('keeps lists inactive for Latest, Starred or unrelated selections', () => {
    expect(popularSections([{ slot: 'lead', mode: 'latest' }, { slot: 'blog', mode: 'pinned' }, { slot: 'social', mode: 'popular' }])).toEqual({ article: false, episode: false })
  })
})
