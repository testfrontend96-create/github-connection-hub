import { expect, it } from 'bun:test'
import { DEFAULT_CONTENT_FILTER, matchesContentFilter } from '../src/admin/contentFilter'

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