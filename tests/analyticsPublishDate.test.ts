import { test, expect } from 'bun:test'
import { analyticsPublishDate } from '../src/admin/analyticsData'

test('Blog and Podcast publication dates keep their calendar day', () => {
  expect(analyticsPublishDate('article', '2026-12-21')).toBe('2026-12-21')
  expect(analyticsPublishDate('episode', '2026-09-21')).toBe('2026-09-21')
})

test('Publication timestamps use Pacific Time', () => {
  expect(analyticsPublishDate('episode', '2026-12-21T03:00:00Z')).toBe('2026-12-20')
})

test('Other page types and missing publication dates have no publication label', () => {
  expect(analyticsPublishDate('page', '2026-12-21')).toBeUndefined()
  expect(analyticsPublishDate('article')).toBeUndefined()
  expect(analyticsPublishDate('episode', 'invalid')).toBeUndefined()
})