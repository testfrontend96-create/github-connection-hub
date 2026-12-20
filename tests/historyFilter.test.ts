import { describe, expect, it } from 'vitest'
import { HISTORY_SECTIONS, matchesHistorySection, parseHistorySection } from '../src/admin/historyFilter'

describe('Admin History section filters', () => {
  it('offers the requested filters in order', () => {
    expect(HISTORY_SECTIONS.map(([, label]) => label)).toEqual(['All', 'Hub', 'Blog', 'Podcast', 'Insights', 'Biohackers'])
  })

  it('groups Insights entries, including Topics, together', () => {
    for (const kind of ['entity', 'topic', 'howto', 'faq']) {
      expect(matchesHistorySection(kind, 'insights')).toBe(true)
    }
    expect(matchesHistorySection('article', 'insights')).toBe(false)
  })

  it('keeps other content in its own Admin section', () => {
    expect(matchesHistorySection('home', 'hub')).toBe(true)
    expect(matchesHistorySection('problem', 'hub')).toBe(true)
    expect(matchesHistorySection('article', 'blog')).toBe(true)
    expect(matchesHistorySection('episode', 'podcast')).toBe(true)
    expect(matchesHistorySection('biohacker', 'biohackers')).toBe(true)
    expect(matchesHistorySection('report', '')).toBe(true)
    expect(matchesHistorySection('report', 'blog')).toBe(false)
  })

  it('falls back to All for an unknown address value', () => {
    expect(parseHistorySection('insights')).toBe('insights')
    expect(parseHistorySection('unknown')).toBe('')
    expect(parseHistorySection(null)).toBe('')
  })
})
