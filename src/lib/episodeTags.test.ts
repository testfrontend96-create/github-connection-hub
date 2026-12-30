import { describe, expect, it } from 'vitest'
import { episodeForMentionScan, episodeNeedsTags, episodePlainText, episodeScanDue, episodeWordCount, mergeEpisodeTopic, scanEpisodeTopics } from './episodeTags'
import { scanMentions } from './mentionScan'

const topics = [
  { slug: 'sleep', name: 'Sleep' },
  { slug: 'longevity', name: 'Longevity' },
  { slug: 'metabolic-health', name: 'Metabolism' },
]

describe('podcast episode tag scanning', () => {
  it('uses description keywords to suggest the primary topic', () => {
    const episode = { title: 'A better nightly routine', description: 'We discuss circadian rhythm, sleep quality, insomnia and how morning light can support a consistent bedtime.' }
    expect(scanEpisodeTopics(episode, topics)[0]).toBe('sleep')
  })

  it('does not choose a topic from unrelated description text', () => {
    expect(scanEpisodeTopics({ title: 'Studio notes', description: 'We discuss recording, editing, publishing and interviewing guests for a thoughtful weekly show.' }, topics)).toEqual([])
  })

  it('adds only one primary topic and never replaces an editor selection', () => {
    expect(mergeEpisodeTopic([], ['sleep', 'longevity'])).toEqual({ next: ['sleep'], added: ['sleep'] })
    expect(mergeEpisodeTopic(['longevity'], ['sleep'])).toEqual({ next: ['longevity'], added: [] })
    expect(mergeEpisodeTopic([], ['sleep'], ['sleep'])).toEqual({ next: [], added: [] })
  })

  it('uses a podcast-sized description threshold and rescans after a substantial change', () => {
    expect(episodeWordCount({ description: 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty' })).toBe(20)
    expect(episodeScanDue(19, null)).toBe(false)
    expect(episodeScanDue(20, null)).toBe(true)
    expect(episodeScanDue(25, 20)).toBe(false)
    expect(episodeScanDue(40, 20)).toBe(true)
  })

  it('finds episodes missing either topics or Insights items', () => {
    expect(episodeNeedsTags({ topics: [], entities: [] })).toBe(true)
    expect(episodeNeedsTags({ topics: ['sleep'], entities: [] })).toBe(true)
    expect(episodeNeedsTags({ topics: [], entities: ['magnesium'] })).toBe(true)
    expect(episodeNeedsTags({ topics: ['sleep'], entities: ['magnesium'] })).toBe(false)
  })

  it('passes the description and takeaways to both scans', () => {
    const episode = { title: 'Evening screens', description: 'Blue light from screens before bed can affect the brain. Blue light exposure may delay sleep.', takeaways: ['Blue light can delay melatonin.'] }
    expect(episodePlainText(episode)).toContain('screens before bed')
    expect(episodePlainText(episode)).toContain('Blue light can delay melatonin')
    expect(scanMentions(episodeForMentionScan(episode), [{ slug: 'blue-light', name: 'Blue Light', summary: 'Light from screens and devices.' }])).toContain('blue-light')
  })
})
