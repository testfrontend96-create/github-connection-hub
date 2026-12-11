import { expect, test } from 'bun:test'
import topics from '../src/data/topics.json'
import cognition from '../src/assets/topics/cognition-matched.webp.asset.json'
import { withTopicArtwork } from '../src/lib/topicArtwork'
import { mergeRows } from '../src/lib/overrides'

test('Cognitive Function gets the new brain picture', () => {
  expect(withTopicArtwork({ slug: 'cognition' }).image).toBe(cognition.url)
})

test('every built-in Topic has sidebar artwork', () => {
  for (const topic of topics) expect(withTopicArtwork(topic).image).toMatch(/^\/__l5e\/assets-v1\//)
})

test('saved Topic artwork replacements and removals override the default', () => {
  const base = [withTopicArtwork({ slug: 'cognition' })]
  const row = { kind: 'topic', slug: 'cognition', visible: true, deleted: false, sort: null, data: { image: 'https://example.com/brain.webp' } }
  expect(mergeRows(base, [row], x => x.slug)[0].image).toBe('https://example.com/brain.webp')
  expect(mergeRows(base, [{ ...row, data: { image: '' } }], x => x.slug)[0].image).toBe('')
})