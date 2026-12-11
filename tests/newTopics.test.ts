import { expect, test } from 'bun:test'
import topics from '../src/data/topics.json'
import biomarkers from '../src/data/entities-biomarkers.json'
import molecules from '../src/data/entities-molecules.json'
import protocols from '../src/data/entities-protocols.json'
import { withTopicArtwork } from '../src/lib/topicArtwork'

const entries = [...biomarkers, ...molecules, ...protocols]
for (const [slug, name] of [['performance', 'Performance'], ['recovery', 'Recovery'], ['tracking', 'Tracking'], ['hormones', 'Hormones']]) {
  test(`${name} has a distinct topic and linked beginner path`, () => {
    const topic = topics.find(t => t.slug === slug)
    expect(topic?.name).toBe(name)
    if (!topic) throw new Error(`Missing ${slug}`)
    expect(withTopicArtwork(topic).image).toMatch(/\.webp$/)
    expect(topic.beginnerPath.length).toBe(slug === 'hormones' ? 4 : 5)
    for (const entrySlug of topic.beginnerPath) {
      expect(entries.find(e => e.slug === entrySlug)?.topics).toContain(slug)
    }
  })
}