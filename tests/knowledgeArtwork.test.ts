import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import topics from '../src/data/topics.json'
import { withTopicArtwork } from '../src/lib/topicArtwork'

type Pointer = { url: string; content_type: string; size: number }
const readPointer = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Pointer

test('every built-in Knowledge Base picture has an optimized WebP version', () => {
  const originalDir = 'src/assets/knowledge'
  const optimizedDir = `${originalDir}/webp`
  const originals = readdirSync(originalDir).filter(name => name.endsWith('.asset.json'))
  const optimized = readdirSync(optimizedDir).filter(name => name.endsWith('.asset.json'))
  expect(optimized.sort()).toEqual(originals.sort())

  let originalBytes = 0
  let optimizedBytes = 0
  for (const name of originals) {
    const original = readPointer(`${originalDir}/${name}`)
    const webp = readPointer(`${optimizedDir}/${name}`)
    expect(webp.content_type).toBe('image/webp')
    expect(webp.url.endsWith('.webp')).toBe(true)
    originalBytes += original.size
    optimizedBytes += webp.size
  }
  expect(originals.length).toBe(30)
  expect(optimizedBytes).toBeLessThan(originalBytes * 0.5)
})

test('every built-in Topic picture is a small WebP', () => {
  for (const topic of topics) {
    const image = withTopicArtwork(topic).image
    expect(image).toMatch(/\.webp$/)
    const pointer = topic.slug === 'recovery'
      ? `src/assets/knowledge/webp/${topic.slug === 'recovery' ? 'zone-2-training' : topic.slug}.asset.json`
      : `src/assets/topics/${topic.slug}.webp.asset.json`
    const artwork = readPointer(pointer)
    expect(artwork.content_type).toBe('image/webp')
    expect(artwork.size).toBeLessThan(150_000)
  }
})
