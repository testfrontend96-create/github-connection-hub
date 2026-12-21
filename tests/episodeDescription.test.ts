import { describe, expect, it } from 'bun:test'
import { parseEpisodeDescription } from '../src/lib/episodeDescription'

describe('Simplecast episode description formatting', () => {
  it('preserves paragraph breaks and line breaks within a paragraph', () => {
    expect(parseEpisodeDescription('First line\nSecond line\n\nNext paragraph')).toEqual([
      { type: 'paragraph', lines: ['First line', 'Second line'] },
      { type: 'paragraph', lines: ['Next paragraph'] },
    ])
  })

  it('groups Simplecast bullet lines into a list between paragraphs', () => {
    expect(parseEpisodeDescription('In this episode:\n• First discovery\n• Second discovery\n\nClosing paragraph')).toEqual([
      { type: 'paragraph', lines: ['In this episode:'] },
      { type: 'unordered-list', items: ['First discovery', 'Second discovery'] },
      { type: 'paragraph', lines: ['Closing paragraph'] },
    ])
  })

  it('keeps list items together when converted HTML leaves blank lines between them', () => {
    expect(parseEpisodeDescription('• First item\n\n• Second item')).toEqual([
      { type: 'unordered-list', items: ['First item', 'Second item'] },
    ])
  })
})
