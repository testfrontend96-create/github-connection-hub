import { expect, it } from 'bun:test'
import { readBlogVisit, saveBlogVisit } from '../src/lib/blogVisit'

const makeStorage = () => {
  const entries = new Map<string, string>()
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value) } }
}

it('restores the loaded articles, filters and exact scroll position for the same history entry', () => {
  const storage = makeStorage()
  const visit = { query: 'sleep', category: 'Sleep', shown: 45, scrollY: 3257 }
  saveBlogVisit(storage, 'first-visit', visit)
  expect(readBlogVisit(storage, 'first-visit')).toEqual(visit)
  expect(readBlogVisit(storage, 'new-visit')).toBeUndefined()
})

it('keeps separate Blog history entries independent', () => {
  const storage = makeStorage()
  saveBlogVisit(storage, 'first', { query: '', category: 'all', shown: 45, scrollY: 3200 })
  saveBlogVisit(storage, 'second', { query: 'energy', category: 'all', shown: 15, scrollY: 300 })
  expect(readBlogVisit(storage, 'first')?.shown).toBe(45)
  expect(readBlogVisit(storage, 'first')?.scrollY).toBe(3200)
  expect(readBlogVisit(storage, 'second')?.query).toBe('energy')
})

it('ignores malformed or unavailable browser storage', () => {
  expect(readBlogVisit({ getItem: () => '{', setItem: () => {} }, 'bad')).toBeUndefined()
  const storage = { getItem: () => { throw new Error('disabled') }, setItem: () => { throw new Error('disabled') } }
  expect(readBlogVisit(storage, 'disabled')).toBeUndefined()
  expect(() => saveBlogVisit(storage, 'disabled', { query: '', category: 'all', shown: 15, scrollY: 0 })).not.toThrow()
})