import { expect, test } from 'bun:test'
import guides from '../src/data/howtos.json'
import topics from '../src/data/topics.json'
import biomarkers from '../src/data/entities-biomarkers.json'
import molecules from '../src/data/entities-molecules.json'
import protocols from '../src/data/entities-protocols.json'

const popularSlugs = [
  'how-to-lose-weight-sustainably', 'how-to-build-muscle',
  'how-to-lower-blood-pressure', 'how-to-improve-memory',
  'how-to-improve-gut-health', 'how-to-lower-cholesterol',
  'how-to-sleep-better', 'how-to-lower-cortisol',
  'how-to-reduce-stress', 'how-to-improve-focus',
]
const entries = [...biomarkers, ...molecules, ...protocols]

test('adds ten distinct popular How To guides while retaining the five existing guides', () => {
  expect(popularSlugs).toHaveLength(10)
  expect(guides).toHaveLength(15)
  expect(new Set(guides.map(g => g.slug)).size).toBe(15)
  for (const slug of popularSlugs) expect(guides.some(g => g.slug === slug)).toBe(true)
  expect(guides.some(g => g.slug === 'how-to-read-your-hrv-trend')).toBe(true)
})

for (const slug of popularSlugs) {
  test(`${slug} has five actionable steps and valid topic and entry connections`, () => {
    const guide = guides.find(g => g.slug === slug)
    if (!guide || !('instructions' in guide)) throw new Error(`Missing guide content: ${slug}`)
    expect(guide.instructions).toHaveLength(5)
    expect(guide.steps).toBe(guide.instructions?.length)
    expect(guide.caution?.length).toBeGreaterThan(0)
    expect(guide.topics).toHaveLength(1)
    for (const topic of guide.topics) expect(topics.some(t => t.slug === topic)).toBe(true)
    expect(guide.entities.length).toBeGreaterThan(0)
    for (const entry of guide.entities) expect(entries.some(e => e.slug === entry)).toBe(true)
    expect(guide.sources?.length).toBeGreaterThan(0)
    for (const source of guide.sources || []) {
      expect(new URL(source.url).protocol).toBe('https:')
      expect(source.label.length).toBeGreaterThan(0)
    }
  })
}