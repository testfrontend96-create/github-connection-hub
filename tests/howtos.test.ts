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

test('retains ten popular How To guides and two unreviewed existing guides', () => {
  expect(popularSlugs).toHaveLength(10)
  expect(guides).toHaveLength(12)
  expect(new Set(guides.map(g => g.slug)).size).toBe(12)
  for (const slug of popularSlugs) expect(guides.some(g => g.slug === slug)).toBe(true)
  expect(guides.some(g => g.slug === 'how-to-find-your-zone-2')).toBe(true)
})

// Monthly US searches reported in the approved review; 1,000 is inclusive.
const removedAtCutoff = [
  ['time-restricted-eating', 1000],
  ['vitamin-d-blood', 260],
  ['caffeine-l-theanine', 480],
  ['how-to-read-your-hrv-trend', 50],
  ['how-to-run-a-two-week-cgm-experiment', 20],
  ['how-to-fix-a-late-sleep-schedule', 320],
] as const

test('restores RBC Magnesium and its Knowledge Base connections', () => {
  const restored = biomarkers.find(entry => entry.slug === 'rbc-magnesium')
  expect(restored?.name).toBe('RBC Magnesium')
  expect(restored?.type).toBe('biomarker')
  expect(molecules.find(entry => entry.slug === 'magnesium')?.measuredBy).toContain('rbc-magnesium')
  expect(molecules.find(entry => entry.slug === 'electrolytes')?.related).toContain('rbc-magnesium')
})

for (const [slug, searches] of removedAtCutoff) {
  test(`${slug} is removed at ${searches} monthly searches (cutoff 1,000)`, () => {
    expect(searches).toBeLessThanOrEqual(1000)
    expect([...entries, ...guides].some(entry => entry.slug === slug)).toBe(false)
    for (const entry of entries) {
      expect(entry.related || []).not.toContain(slug)
      expect('measuredBy' in entry ? entry.measuredBy : []).not.toContain(slug)
    }
    for (const guide of guides) expect(guide.entities).not.toContain(slug)
    for (const topic of topics) expect(topic.beginnerPath).not.toContain(slug)
  })
}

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