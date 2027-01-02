import { test, expect } from 'bun:test'
import { analyticsCreationDates, analyticsPageDate, analyticsPublishDate } from '../src/admin/analyticsData'

test('Blog and Podcast publication dates keep their calendar day', () => {
  expect(analyticsPublishDate('2026-12-21')).toBe('2026-12-21')
  expect(analyticsPublishDate('2026-09-21')).toBe('2026-09-21')
})

test('Publication timestamps use Pacific Time', () => {
  expect(analyticsPublishDate('2026-12-21T03:00:00Z')).toBe('2026-12-20')
})

test('Missing publication dates use the recorded creation date', () => {
  expect(analyticsPageDate(undefined, '2026-12-21T03:00:00Z')).toBe('2026-12-20')
  expect(analyticsPageDate({ date: '2026-12-21' }, '2026-12-01')).toBe('2026-12-21')
  expect(analyticsPageDate({ created: '2026-12-01' }, '2026-12-21')).toBe('2026-12-01')
  expect(analyticsPageDate({ createdAt: '2026-12-01' }, '2026-12-21')).toBe('2026-12-01')
  expect(analyticsPageDate(undefined)).toBeUndefined()
  expect(analyticsPageDate({ date: 'invalid' }, 'invalid')).toBeUndefined()
})

test('Creation history keeps the earliest valid date for each entry', () => {
  expect(analyticsCreationDates([
    { kind: 'topic', slug: 'sleep', created_at: '2026-12-11T12:00:00Z' },
    { kind: 'topic', slug: 'sleep', created_at: '2026-12-10T12:00:00Z' },
    { kind: 'topic', slug: 'recovery', created_at: 'invalid' },
  ])).toEqual({ 'topic:sleep': '2026-12-10' })
})
