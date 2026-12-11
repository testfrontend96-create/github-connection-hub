import { describe, expect, it } from 'bun:test'
import articles from '../src/data/articles.json'
import detail from '../src/data/article-details/longevity-diet.json'
import biomarkers from '../src/data/entities-biomarkers.json'
import molecules from '../src/data/entities-molecules.json'
import protocols from '../src/data/entities-protocols.json'

describe('latest article import', () => {
  it('adds one dated article with a single primary topic', () => {
    const matches = articles.filter(a => a.slug === 'longevity-diet')
    expect(matches).toHaveLength(1)
    expect(matches[0]?.date).toBe('2026-12-11')
    expect(matches[0]?.topics).toEqual(['nutrition'])
  })

  it('links only to existing Knowledge Base entries', () => {
    const known = new Set([...biomarkers, ...molecules, ...protocols].map(e => e.slug))
    const article = articles.find(a => a.slug === 'longevity-diet')
    expect(article?.entities.length).toBe(6)
    for (const slug of article?.entities || []) expect(known.has(slug)).toBe(true)
  })

  it('retains structured content and project-owned WebP pictures', () => {
    const article = articles.find(a => a.slug === 'longevity-diet')
    const images = detail.blocks.filter(b => b.t === 'img')
    expect(images).toHaveLength(5)
    for (const url of [article?.image, ...images.map(b => 'src' in b ? b.src : undefined)]) {
      expect(url).toMatch(/^\/__l5e\/assets-v1\/.+\.webp$/)
    }
    expect(detail.blocks.filter(b => b.t === 'h2')).toHaveLength(7)
    expect(detail.blocks.filter(b => b.t === 'table')).toHaveLength(1)
    expect(detail.faq).toHaveLength(5)
  })
})