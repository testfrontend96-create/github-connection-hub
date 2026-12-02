import { describe, expect, it } from 'bun:test'
import { RICH_BODY_SLUGS, blocksToDoc, docToBlocks, inlineToNodes, nodesToInline } from '../src/admin/richBody'

describe('rich article body', () => {
  it('keeps every section of the pilot article when it is opened and saved again', async () => {
    for (const slug of RICH_BODY_SLUGS) {
      const { blocks } = await Bun.file(`src/data/article-details/${slug}.json`).json()
      const normal = blocks.map((b: any) => (b.t === 'img' ? { ...b, alt: b.alt || '' } : b))
      expect(docToBlocks(blocksToDoc(blocks))).toEqual(normal)
    }
  })
  it('keeps links and bold text, including bold inside a link', () => {
    for (const text of ['Plain', 'A **bold** word', 'See [the guide](https://x.test/a) now', '[**Bold link**](https://x.test) and **more**']) {
      expect(nodesToInline(inlineToNodes(text))).toBe(text)
    }
  })
  it('numbers lists continuously within a section and restarts after a section heading', () => {
    const doc = blocksToDoc([{ t: 'ol', items: ['a'] }, { t: 'p', text: 'x' }, { t: 'ol', items: ['b', 'c'] }, { t: 'h2', text: 'Next' }, { t: 'ol', items: ['d'] }])
    expect(doc.content.filter((n: any) => n.type === 'orderedList').map((n: any) => n.attrs.start)).toEqual([1, 2, 1])
  })
  it('keeps promos and videos in place and drops empty paragraphs', () => {
    const blocks = [{ t: 'events' }, { t: 'video', id: 'abcdefghijk' }, { t: 'academy' }]
    const doc = blocksToDoc(blocks)
    doc.content.push({ type: 'paragraph' })
    expect(docToBlocks(doc)).toEqual(blocks)
  })
  it('saves excerpt paragraphs as notes and restores their quote formatting', () => {
    const doc = { type: 'doc', content: [{ type: 'blockquote', content: [
      { type: 'paragraph', content: inlineToNodes('A **quoted** passage.') },
      { type: 'paragraph', content: inlineToNodes('Another excerpt.') },
    ] }] }
    const blocks = docToBlocks(doc)
    expect(blocks).toEqual([{ t: 'note', text: 'A **quoted** passage.' }, { t: 'note', text: 'Another excerpt.' }])
    expect(blocksToDoc(blocks).content.map((node: any) => node.type)).toEqual(['blockquote', 'blockquote'])
  })
})
