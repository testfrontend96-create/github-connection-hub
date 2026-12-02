import { describe, expect, it } from 'bun:test'
import { blocksToDoc, docToBlocks, inlineToNodes, nodesToInline } from '../src/admin/richBody'

describe('rich article body', () => {
  it('keeps every section of every article when it is opened and saved again', async () => {
    const files = [...new Bun.Glob('*.json').scanSync('src/data/article-details')]
    expect(files.length).toBeGreaterThan(100)
    for (const file of files) {
      const { blocks } = await Bun.file(`src/data/article-details/${file}`).json()
      const normal = blocks.map((b: any) => (b.t === 'img' ? { ...b, alt: b.alt || '' } : b))
      expect(docToBlocks(blocksToDoc(blocks))).toEqual(normal)
    }
  })
  it('gives a new or split-off section heading its own anchor', () => {
    const doc = blocksToDoc([{ t: 'h2', text: 'Sleep', id: 'sleep-basics' }, { t: 'h2', text: 'Light', id: 'sleep-basics' }])
    doc.content.push({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Food' }] })
    expect(docToBlocks(doc).map((b: any) => b.id)).toEqual(['sleep-basics', 'light', 'food'])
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
  it('opens "How to start" paragraphs as quotes with that label and saves them back unchanged', () => {
    const blocks = [{ t: 'p', text: 'How to start: walk **ten** minutes.' }]
    const doc = blocksToDoc(blocks)
    expect(doc.content[0].type).toBe('blockquote')
    expect(doc.content[0].content[0]).toEqual({ type: 'quoteLabel', attrs: { t: 'p' }, content: [{ type: 'text', text: 'How to start' }] })
    expect(docToBlocks(doc)).toEqual(blocks)
  })
  it('saves an edited quote label with the quote, and no label when it is cleared', () => {
    const doc = blocksToDoc([{ t: 'p', text: 'How to start: Begin with one glass of water.' }])
    doc.content[0].content[0].content[0].text = 'Pro tip'
    expect(docToBlocks(doc)).toEqual([{ t: 'note', label: 'Pro tip', text: 'Begin with one glass of water.' }])
    expect(docToBlocks(blocksToDoc(docToBlocks(doc)))).toEqual([{ t: 'note', label: 'Pro tip', text: 'Begin with one glass of water.' }])
    delete doc.content[0].content[0].content
    expect(docToBlocks(doc)).toEqual([{ t: 'note', text: 'Begin with one glass of water.' }])
  })
  it('keeps picture captions and leaves pictures without one unchanged', () => {
    const blocks = [{ t: 'img', src: 'a.webp', alt: 'A', caption: 'Morning walk' }, { t: 'img', src: 'b.webp', alt: '' }]
    expect(docToBlocks(blocksToDoc(blocks))).toEqual(blocks)
  })
  it('keeps article cards and the subscribe box where they are placed', () => {
    const blocks = [{ t: 'p', text: 'Before' }, { t: 'article', slug: 'some-article' }, { t: 'newsletter' }, { t: 'p', text: 'After' }]
    expect(docToBlocks(blocksToDoc(blocks))).toEqual(blocks)
  })
})
