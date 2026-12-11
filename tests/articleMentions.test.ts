import { expect, test } from 'bun:test'
import articles from '../src/data/articles.json'
import biomarkers from '../src/data/entities-biomarkers.json'
import molecules from '../src/data/entities-molecules.json'
import protocols from '../src/data/entities-protocols.json'
import additions from './fixtures/article-mention-additions.json'

const known = new Set([...biomarkers, ...molecules, ...protocols].map(entry => entry.slug))

for (const [slug, mentions] of Object.entries(additions)) {
  test(`${slug} retains its reviewed new Knowledge Base mentions`, () => {
    const article = articles.find(item => item.slug === slug)
    expect(article).toBeDefined()
    const actual = article?.entities || []
    expect(new Set(actual).size).toBe(actual.length)
    for (const mention of mentions) {
      expect(known.has(mention)).toBe(true)
      expect(actual).toContain(mention)
    }
  })
}

test('does not confuse everyday if with Intermittent Fasting', () => {
  expect(articles.find(article => article.slug === 'menopause-biohacking')?.entities).not.toContain('intermittent-fasting')
})

test('does not tag drugs that occur only in suggested-article cards', () => {
  expect(articles.find(article => article.slug === 'peptides-for-energy-and-longevity')?.entities).not.toContain('tirzepatide')
  expect(articles.find(article => article.slug === 'glp-1s-rapamycin-metformin-longevity-therapies')?.entities).not.toContain('tirzepatide')
})

test('does not confuse dietary MCT oil with the Triglycerides blood marker', () => {
  expect(articles.find(article => article.slug === 'biohacking-coffee')?.entities).not.toContain('triglycerides')
})