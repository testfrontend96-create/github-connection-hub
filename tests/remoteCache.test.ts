import { describe, expect, it } from 'bun:test'
import { REMOTE_MAX_AGE_MS, contentChanged, readSnapshot, writeSnapshot } from '../src/lib/remoteCache'

const memory = () => {
  const items = new Map<string, string>()
  return { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => { items.set(k, v) }, removeItem: (k: string) => { items.delete(k) } }
}

describe('saved copy of live content', () => {
  it('starts a returning visit from the copy saved on the last visit', () => {
    const storage = memory()
    writeSnapshot({ feedEpisodes: [{ title: 'Latest' }] }, 1000, storage)
    expect(readSnapshot(1000 + 60_000, storage)?.content).toEqual({ feedEpisodes: [{ title: 'Latest' }] })
  })
  it('waits for fresh content instead of showing a copy older than six hours', () => {
    const storage = memory()
    writeSnapshot({ rows: [] }, 1000, storage)
    expect(REMOTE_MAX_AGE_MS).toBe(6 * 60 * 60 * 1000)
    expect(readSnapshot(1000 + REMOTE_MAX_AGE_MS + 1, storage)).toBeNull()
  })
  it('ignores a missing or damaged copy and survives a full store', () => {
    const storage = memory()
    expect(readSnapshot(1, storage)).toBeNull()
    storage.setItem('hub-remote-v1', '{broken')
    expect(readSnapshot(1, storage)).toBeNull()
    const full = { ...memory(), setItem: () => { throw new Error('quota') } }
    expect(() => writeSnapshot({ rows: [] }, 1, full)).not.toThrow()
  })
  it('detects a renamed episode or new artwork', () => {
    const before = { feedEpisodes: [{ title: 'Old name', image: 'a.jpg' }] }
    expect(contentChanged(before, { feedEpisodes: [{ title: 'Old name', image: 'a.jpg' }] })).toBe(false)
    expect(contentChanged(before, { feedEpisodes: [{ title: 'New name', image: 'a.jpg' }] })).toBe(true)
    expect(contentChanged(before, { feedEpisodes: [{ title: 'Old name', image: 'b.jpg' }] })).toBe(true)
  })
})
