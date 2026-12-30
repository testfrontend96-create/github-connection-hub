import { describe, expect, it } from 'vitest'
import { readPodcastVisit, savePodcastVisit } from './podcastVisit'

const makeStorage = () => {
  const entries = new Map<string, string>()
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value) } }
}

describe('Podcast visits', () => {
  it('restores the filters and exact scroll position for the same history entry', () => {
    const storage = makeStorage()
    const visit = { query: 'sleep', topic: 'sleep', scrollY: 3257 }
    savePodcastVisit(storage, 'first-visit', visit)
    expect(readPodcastVisit(storage, 'first-visit')).toEqual(visit)
    expect(readPodcastVisit(storage, 'new-visit')).toBeUndefined()
  })

  it('keeps separate Podcast history entries independent', () => {
    const storage = makeStorage()
    savePodcastVisit(storage, 'first', { query: '', topic: 'all', scrollY: 3200 })
    savePodcastVisit(storage, 'second', { query: 'energy', topic: 'all', scrollY: 300 })
    expect(readPodcastVisit(storage, 'first')?.scrollY).toBe(3200)
    expect(readPodcastVisit(storage, 'second')?.query).toBe('energy')
  })

  it('ignores malformed or unavailable browser storage', () => {
    expect(readPodcastVisit({ getItem: () => '{', setItem: () => {} }, 'bad')).toBeUndefined()
    const storage = { getItem: () => { throw new Error('disabled') }, setItem: () => { throw new Error('disabled') } }
    expect(readPodcastVisit(storage, 'disabled')).toBeUndefined()
    expect(() => savePodcastVisit(storage, 'disabled', { query: '', topic: 'all', scrollY: 0 })).not.toThrow()
  })
})
