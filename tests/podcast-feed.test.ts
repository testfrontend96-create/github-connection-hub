import { describe, expect, it } from 'bun:test'
import { mergeEpisodeFeed } from '../src/lib/podcastFeed'

describe('Simplecast episode merging', () => {
  it('adds newly published RSS episodes without removing the saved fallback', () => {
    const saved = [{ slug: 'saved-episode', title: 'Saved episode', topics: ['sleep'] }]
    const live = [{ slug: 'brand-new', title: 'Brand new', date: '2026-11-23' }]
    const result = mergeEpisodeFeed(saved, live)
    expect(result.map((episode) => episode.slug)).toEqual(['saved-episode', 'brand-new'])
    expect(result[1].topics).toEqual([])
  })

  it('uses live artwork and audio while preserving curated links and the stable URL', () => {
    const saved = [{
      slug: 'stable-url', title: 'A “Normal” Test!', description: 'Curated notes',
      topics: ['longevity'], entities: ['hs-crp'], image: 'old.jpg', audio: 'old.mp3',
    }]
    const live = [{
      slug: 'a-normal-test', title: 'A Normal Test', guid: 'simplecast-id',
      description: 'Feed notes', image: 'new.jpg', audio: 'new.mp3', date: '2026-11-23',
    }]
    const [result] = mergeEpisodeFeed(saved, live)
    expect(result.slug).toBe('stable-url')
    expect(result.description).toBe('Curated notes')
    expect(result.topics).toEqual(['longevity'])
    expect(result.entities).toEqual(['hs-crp'])
    expect(result.image).toBe('new.jpg')
    expect(result.audio).toBe('new.mp3')
    expect(result.guid).toBe('simplecast-id')
  })
})
