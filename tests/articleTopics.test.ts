import { expect, test } from 'bun:test'
import articles from '../src/data/articles.json'
import topics from '../src/data/topics.json'

const known = new Set((topics as { slug: string }[]).map(t => t.slug))
const topicOf = (slug: string) => (articles as { slug: string; topics: string[] }[]).find(a => a.slug === slug)?.topics

test('every Blog article carries at most one Hub topic, and it is a real topic', () => {
  for (const a of articles as { slug: string; topics: string[] }[]) {
    expect(a.topics.length, a.slug).toBeLessThanOrEqual(1)
    for (const t of a.topics) expect(known.has(t), `${a.slug}: ${t}`).toBe(true)
  }
})

test('articles sit in the newer topic that names their subject', () => {
  expect(topicOf('top-peptides-for-hair-growth')).toEqual(['peptides'])
  expect(topicOf('nootropics-in-biohacking-definition-examples-and-benefits')).toEqual(['nootropics'])
  expect(topicOf('best-biohacking-supplements')).toEqual(['supplements'])
  expect(topicOf('metcon-workouts')).toEqual(['fitness'])
  expect(topicOf('walking-meditation')).toEqual(['meditation'])
  expect(topicOf('intermittent-fasting')).toEqual(['fasting'])
  expect(topicOf('top-rated-dna-tests')).toEqual(['genetics'])
  expect(topicOf('biohacking-secrets-for-hair')).toEqual(['aesthetics'])
  expect(topicOf('the-science-of-nad-benefits-risks')).toEqual(['mitochondria'])
  expect(topicOf('fish-oil-myths-heart-health-longevity')).toEqual(['inflammation'])
})
