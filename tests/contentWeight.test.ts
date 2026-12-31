import { describe, expect, it } from 'bun:test'
import { EPISODE_PREVIEW_CHARS, contentDetail, fullDescription, slimContent } from '../src/lib/contentWeight'

const long = 'word '.repeat(400)
const picture = { t: 'img', src: 'https://example.com/a.webp' }
const full = {
  rows: [
    { kind: 'article', slug: 'a', data: { title: 'A', detail: { author: { name: 'Irene' }, intro: 'Intro', highlights: ['x'], blocks: [{ t: 'p', text: long }, picture] } } },
    { kind: 'entity', slug: 'e', data: { name: 'E', summary: 'S', faq: [{ q: 'Q', a: 'A' }], keyFacts: [{ label: 'L', value: 'V' }], blocks: [{ t: 'p', text: long }] } },
    { kind: 'entity', slug: 'old', data: { name: 'Old', sections: [{ h: 'Head', body: ['Text'] }] } },
    { kind: 'biohacker', slug: 'b', data: { bio: [long] } },
  ],
  feedEpisodes: [{ guid: 'g1', title: 'One', description: long }, { guid: 'g2', title: 'Two', description: 'Short' }],
}

describe('light startup content', () => {
  const slim = slimContent(full)
  it('keeps episode previews long enough for every list and leaves the rest out', () => {
    expect(slim.feedEpisodes[0]!['description']).toBe(long.slice(0, EPISODE_PREVIEW_CHARS))
    expect(EPISODE_PREVIEW_CHARS).toBeGreaterThan(400)
    expect(slim.feedEpisodes[1]).toBe(full.feedEpisodes[1])
  })
  it('never cuts an emoji in half at the end of a preview', () => {
    const text = 'a'.repeat(EPISODE_PREVIEW_CHARS - 1) + '👉 and more text after it'
    const cut = slimContent({ rows: [], feedEpisodes: [{ guid: 'g', description: text }] }).feedEpisodes[0]!['description']
    expect(cut).toBe('a'.repeat(EPISODE_PREVIEW_CHARS - 1))
    expect(JSON.parse(JSON.stringify(cut))).toBe(cut)
    expect(fullDescription(cut, { description: text })).toBe(text)
  })
  it('keeps an article byline, intro and cover picture but not its body', () => {
    expect(slim.rows[0]!.data['detail']).toEqual({ author: { name: 'Irene' }, intro: 'Intro', blocks: [picture] })
  })
  it('leaves entry bodies and key facts out but keeps what the directory shows', () => {
    expect(slim.rows[1]!.data).toEqual({ name: 'E', summary: 'S', faq: [{ q: 'Q', a: 'A' }] })
    expect(slim.rows[3]).toBe(full.rows[3])
  })
  it('is idempotent and never changes the full copy', () => {
    expect(slimContent(slim)).toEqual(slim)
    expect(full.rows[0]!.data['detail'].blocks).toHaveLength(2)
    expect(full.feedEpisodes[0]!['description']).toBe(long)
  })
  it('hands a detail page exactly what was left out', () => {
    expect(contentDetail(full, 'episode', 'g1')).toEqual({ description: long })
    expect(contentDetail(full, 'article', 'a')).toEqual({ detail: full.rows[0]!.data['detail'] })
    expect(contentDetail(full, 'entity', 'e')).toEqual({ blocks: full.rows[1]!.data['blocks'], keyFacts: full.rows[1]!.data['keyFacts'] })
    expect(contentDetail(full, 'entity', 'old')).toEqual({ blocks: [{ t: 'h2', text: 'Head', id: 'head' }, { t: 'p', text: 'Text' }] })
    expect(contentDetail(full, 'entity', 'missing')).toBeNull()
    expect(contentDetail(full, 'episode', 'missing')).toBeNull()
  })
  it('restores a full description over its preview but keeps an edited one', () => {
    expect(fullDescription(slim.feedEpisodes[0]!['description'], { description: long })).toBe(long)
    expect(fullDescription('Rewritten in Admin', { description: long })).toBe('Rewritten in Admin')
    expect(fullDescription('Preview', null)).toBe('Preview')
  })
})
