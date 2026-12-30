import { describe, expect, it } from 'vitest'
import { readPageScroll, savePageScroll } from './pageScroll'

const makeStorage = () => {
  const entries = new Map<string, string>()
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value) } }
}

describe('Public page scroll memory', () => {
  it('restores the exact position for the same history entry', () => {
    const storage = makeStorage()
    savePageScroll(storage, 'first-visit', 3257)
    expect(readPageScroll(storage, 'first-visit')).toBe(3257)
    expect(readPageScroll(storage, 'new-visit')).toBeUndefined()
  })

  it('keeps separate history entries independent', () => {
    const storage = makeStorage()
    savePageScroll(storage, 'first', 3200)
    savePageScroll(storage, 'second', 300)
    expect(readPageScroll(storage, 'first')).toBe(3200)
    expect(readPageScroll(storage, 'second')).toBe(300)
  })

  it('ignores malformed, invalid or unavailable browser storage', () => {
    expect(readPageScroll({ getItem: () => '{', setItem: () => {} }, 'bad')).toBeUndefined()
    expect(readPageScroll({ getItem: () => '-4', setItem: () => {} }, 'negative')).toBeUndefined()
    const storage = { getItem: () => { throw new Error('disabled') }, setItem: () => { throw new Error('disabled') } }
    expect(readPageScroll(storage, 'disabled')).toBeUndefined()
    expect(() => savePageScroll(storage, 'disabled', 0)).not.toThrow()
    expect(() => savePageScroll(makeStorage(), 'invalid', Number.NaN)).not.toThrow()
  })
})
