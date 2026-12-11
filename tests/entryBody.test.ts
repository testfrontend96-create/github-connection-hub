import { describe, expect, it } from 'bun:test'
import { blocksToDoc, docToBlocks } from '../src/admin/richBody'
import { entryBlocks, sectionsToBlocks, upgradeEntry } from '../src/lib/entryBody'
import { KIND_DEFS } from '../src/admin/schemas'

const files = ['molecules', 'biomarkers', 'protocols']
const load = async () => (await Promise.all(files.map((n) => Bun.file(`src/data/entities-${n}.json`).json()))).flat()

describe('Knowledge Base entry body', () => {
  it('turns headed sections into blocks without dropping a paragraph or a bullet', () => {
    expect(sectionsToBlocks([
      { h: 'What it is', body: ['First paragraph.', 'Second paragraph.'] },
      { h: 'How to use it', list: ['One', 'Two'] },
    ])).toEqual([
      { t: 'h2', text: 'What it is', id: 'what-it-is' },
      { t: 'p', text: 'First paragraph.' },
      { t: 'p', text: 'Second paragraph.' },
      { t: 'h2', text: 'How to use it', id: 'how-to-use-it' },
      { t: 'ul', items: ['One', 'Two'] },
    ])
  })

  it('reads an entry saved before the change through its sections, and a newer one through its blocks', () => {
    const old = { name: 'X', sections: [{ h: 'A', body: ['b'] }] }
    expect(upgradeEntry(old)).toEqual({ name: 'X', blocks: [{ t: 'h2', text: 'A', id: 'a' }, { t: 'p', text: 'b' }] })
    expect(entryBlocks(old)).toEqual([{ t: 'h2', text: 'A', id: 'a' }, { t: 'p', text: 'b' }])
    const saved = { name: 'X', blocks: [{ t: 'p', text: '**bold**' }] }
    expect(upgradeEntry(saved)).toBe(saved)
    expect(entryBlocks(saved)).toBe(saved.blocks)
  })

  it('stores every built-in entry as blocks that survive opening and saving in the rich editor', async () => {
    const all = await load()
    expect(all.length).toBeGreaterThan(90)
    for (const e of all) {
      expect(e.sections).toBeUndefined()
      expect(e.blocks.length).toBeGreaterThan(1)
      expect(e.blocks[0].t).toBe('h2')
      expect(docToBlocks(blocksToDoc(e.blocks))).toEqual(e.blocks)
    }
  })

  it('edits the entry body with the article body field', () => {
    const fields = KIND_DEFS.find((d) => d.kind === 'entity')!.fields
    expect(fields.find((f) => f.k === 'blocks')?.type).toBe('blocks')
    expect(fields.some((f) => f.k === 'sections')).toBe(false)
  })
})
