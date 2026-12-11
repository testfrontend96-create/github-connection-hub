import { expect, test } from 'bun:test'
import { fittingTagCount, rankArticleTags } from '../src/lib/articleTagRelevance'
import menopause from '../src/data/article-details/menopause-biohacking.json'
import articles from '../src/data/articles.json'
import protocols from '../src/data/entities-protocols.json'
import molecules from '../src/data/entities-molecules.json'
import biomarkers from '../src/data/entities-biomarkers.json'

const entries = { magnesium: { name: 'Magnesium' }, 'sleep-protocol': { name: 'Sleep Protocol' }, meditation: { name: 'Meditation' } }
test('the article subject ranks first ahead of incidental mentions', () => {
  expect(rankArticleTags({ title: 'Improve sleep', entities: ['magnesium', 'sleep-protocol', 'meditation'] }, { blocks: [{ t: 'p', text: 'Magnesium magnesium magnesium. Meditation.' }] }, entries)[0]).toBe('sleep-protocol')
})
test('headings and body determine relevance without counting promotion cards', () => {
  expect(rankArticleTags({ title: 'Healthy habits', entities: ['meditation', 'magnesium'] }, { blocks: [{ t: 'article', text: 'Meditation meditation meditation' }, { t: 'h2', text: 'Magnesium benefits' }] }, entries)).toEqual(['magnesium', 'meditation'])
})
test('only the first line of highest ranked tags fits, without skipping a wider tag', () => {
  expect(fittingTagCount([80, 100, 40], 150, 8)).toBe(1)
  expect(fittingTagCount([80, 100, 40], 188, 8)).toBe(2)
})
test('a tag wider than the available line is not displayed', () => {
  expect(fittingTagCount([180, 40], 150, 8)).toBe(0)
})
test('the menopause article ranks Sleep Protocol first for its sleep subject', () => {
  const article = articles.find(item => item.slug === 'menopause-biohacking')
  if (!article) throw new Error('Missing menopause article')
  const catalog = Object.fromEntries([...protocols, ...molecules, ...biomarkers].map(entry => [entry.slug, entry]))
  expect(rankArticleTags(article, menopause, catalog)[0]).toBe('sleep-hygiene-protocol')
})