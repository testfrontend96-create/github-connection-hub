import { describe, expect, it } from 'bun:test'
import { HOME_TOPIC_SECTIONS, prioritizeTopicStories, selectTopicStories } from '../src/lib/homeTopicStories'

it('shows only the five requested homepage Topic sections in order', () => {
  expect(HOME_TOPIC_SECTIONS).toEqual([
    ['peptides', 'Peptides'],
    ['longevity', 'Longevity'],
    ['sleep', 'Sleep'],
    ['cognition', 'Mind'],
    ['supplements', 'Supplements'],
  ])
})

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
  for (const kind of ['episode', 'article', 'report']) {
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
  it('shows only one How-to per Topic', () => {
    const pool = [1, 2, 3].map(n => ({ u: `/guides/${n}`, k: 'howto', kick: 'How-to' }))
    expect(selectTopicStories(pool, 'cognition')).toEqual([pool[0]])
  })
  for (const label of ['Supplement', 'Compound', 'Biomarker', 'Protocol', 'Concept', 'Device', 'Diagnostic', 'Environmental', 'FAQ', 'Topic']) {
    it(`shows only one Insights ${label} while allowing a different Insights type`, () => {
      const pool = [
        { u: '/knowledge/1', k: 'entity', kick: label },
        { u: '/knowledge/2', k: 'entity', kick: label },
        { u: '/knowledge/3', k: 'entity', kick: 'Different type' },
        { u: '/articles/1', k: 'article' },
        { u: '/articles/2', k: 'article' },
      ]
      expect(selectTopicStories(pool, 'tracking')).toEqual([pool[0], pool[2], pool[3], pool[4]])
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
  for (const [topic] of HOME_TOPIC_SECTIONS) {
    it(`fills ${topic} with up to four Blog articles when no other format is available`, () => {
      const pool = [1, 2, 3, 4, 5].map(n => ({ u: `/articles/${n}`, k: 'article' }))
      expect(selectTopicStories(pool, topic)).toEqual(pool.slice(0, 4))
    })
  }
  it('keeps the diverse mix first and backfills only remaining slots with articles', () => {
    const pool = [
      ...[1, 2, 3, 4].map(n => ({ u: `/articles/${n}`, k: 'article' })),
      { u: '/guides/1', k: 'howto' }, { u: '/guides/2', k: 'howto' },
    ]
    expect(selectTopicStories(pool, 'supplements')).toEqual([pool[0], pool[1], pool[4], pool[2]])
  })
  it('keeps a short article pool without duplicates', () => {
    const pool = [1, 2, 3].map(n => ({ u: `/articles/${n}`, k: 'article' }))
    expect(selectTopicStories(pool, 'peptides')).toEqual(pool)
  })
})