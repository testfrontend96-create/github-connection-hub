import { describe, expect, it } from 'bun:test'
import { prioritizeTopicStories, selectTopicStories } from '../src/lib/homeTopicStories'

const stories = [
  { u: '/knowledge/blood-pressure' },
  { u: '/articles/biological-age-tests' },
  { u: '/articles/longevity-hype-vs-science' },
]

describe('homepage Topic lead choice', () => {
  it('shows biological tests first in Longevity without losing other stories', () => {
    expect(prioritizeTopicStories(stories, 'longevity').map(s => s.u)).toEqual([
      '/articles/biological-age-tests', '/knowledge/blood-pressure', '/articles/longevity-hype-vs-science',
    ])
    expect(stories[0].u).toBe('/knowledge/blood-pressure')
  })
  it('preserves other Topic orders and a list without the selected article', () => {
    expect(prioritizeTopicStories(stories, 'mind')).toEqual(stories)
    expect(prioritizeTopicStories([stories[0], stories[2]], 'longevity')).toEqual([stories[0], stories[2]])
  })
})

describe('homepage Topic content mix', () => {
  for (const kind of ['howto', 'episode', 'article', 'entity', 'report']) {
    it(`shows no more than two ${kind} entries and fills with other types`, () => {
      const pool = [
        ...[1, 2, 3, 4].map(n => ({ u: `/${kind}/${n}`, k: kind })),
        { u: '/other/1', k: 'other' }, { u: '/other/2', k: 'other' },
      ]
      expect(selectTopicStories(pool, 'cognition').map(s => s.u)).toEqual([
        `/${kind}/1`, `/${kind}/2`, '/other/1', '/other/2',
      ])
    })
  }
  it('keeps Biological Age Tests first in Longevity while capping articles', () => {
    const pool = [
      { u: '/articles/1', k: 'article' }, { u: '/articles/2', k: 'article' },
      { u: '/articles/biological-age-tests', k: 'article' },
      { u: '/guides/1', k: 'howto' }, { u: '/podcast/1', k: 'episode' },
    ]
    expect(selectTopicStories(pool, 'longevity').map(s => s.u)).toEqual([
      '/articles/biological-age-tests', '/articles/1', '/guides/1', '/podcast/1',
    ])
  })
  it('leaves fewer cards when no other type is available rather than exceeding the cap', () => {
    expect(selectTopicStories([1, 2, 3].map(n => ({ u: `/podcast/${n}`, k: 'episode' })), 'sleep')).toHaveLength(2)
  })
})