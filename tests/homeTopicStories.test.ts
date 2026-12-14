import { describe, expect, it } from 'bun:test'
import { prioritizeTopicStories } from '../src/lib/homeTopicStories'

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