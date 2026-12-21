import { test, expect } from 'bun:test'
import { analyticsDate } from '../src/admin/analyticsData'

test('Analytics uses the previous Pacific date before winter midnight', () => {
  expect(analyticsDate('2026-12-21T03:22:00Z')).toBe('2026-12-20')
  expect(analyticsDate('2026-12-21T07:59:59Z')).toBe('2026-12-20')
  expect(analyticsDate('2026-12-21T08:00:00Z')).toBe('2026-12-21')
})

test('Analytics automatically uses daylight saving time in summer', () => {
  expect(analyticsDate('2026-07-21T06:59:59Z')).toBe('2026-07-20')
  expect(analyticsDate('2026-07-21T07:00:00Z')).toBe('2026-07-21')
})

test('Analytics keeps the correct date through both daylight saving transitions', () => {
  expect(analyticsDate('2026-03-08T09:59:59Z')).toBe('2026-03-08')
  expect(analyticsDate('2026-03-08T10:00:00Z')).toBe('2026-03-08')
  expect(analyticsDate('2026-11-01T08:59:59Z')).toBe('2026-11-01')
  expect(analyticsDate('2026-11-01T09:00:00Z')).toBe('2026-11-01')
})

test('Analytics leaves unavailable dates as a dash', () => {
  expect(analyticsDate('not a timestamp')).toBe('—')
})