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
  // Pictures added after the conversion exist only as WebP, so the optimized set may be larger.
  expect(optimized).toEqual(expect.arrayContaining(originals))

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
  const pointers = readdirSync('src/assets/topics')
    .filter(name => name.endsWith('.asset.json'))
    .map(name => readPointer(`src/assets/topics/${name}`))
  // Topics can reuse optimized Knowledge Base artwork rather than duplicate files.
  pointers.push(...readdirSync('src/assets/knowledge/webp')
    .filter(name => name.endsWith('.asset.json'))
    .map(name => readPointer(`src/assets/knowledge/webp/${name}`)))
  for (const topic of topics) {
    const image = withTopicArtwork(topic).image
    expect(image).toMatch(/\.webp$/)
    const artwork = pointers.find(pointer => pointer.url === image)
    if (!artwork) throw new Error(`Missing artwork pointer for ${topic.slug}`)
    expect(artwork.content_type).toBe('image/webp')
    expect(artwork.size).toBeLessThan(150_000)
  }
})
