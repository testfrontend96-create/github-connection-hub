import { expect, it } from 'bun:test'
import { contentFilterCounts, DEFAULT_CONTENT_FILTER, matchesContentFilter } from '../src/admin/contentFilter'

it('defaults content lists to Active', () => {
  expect(DEFAULT_CONTENT_FILTER).toBe('active')
})
it('Active includes visible entries and excludes hidden entries', () => {
  expect(matchesContentFilter(true, 'active')).toBe(true)
  expect(matchesContentFilter(false, 'active')).toBe(false)
})
it('Hidden includes hidden entries and excludes visible entries', () => {
  expect(matchesContentFilter(false, 'hidden')).toBe(true)
  expect(matchesContentFilter(true, 'hidden')).toBe(false)
})
it('All includes both visible and hidden entries', () => {
  expect(matchesContentFilter(true, 'all')).toBe(true)
  expect(matchesContentFilter(false, 'all')).toBe(true)
})
it('counts Active, Hidden and All from entry visibility', () => {
  expect(contentFilterCounts([{ _visible: true }, { _visible: false }, { _visible: true }])).toEqual({ active: 2, hidden: 1, all: 3 })
  expect(contentFilterCounts([])).toEqual({ active: 0, hidden: 0, all: 0 })
})