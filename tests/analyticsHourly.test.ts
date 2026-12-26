import { test, expect } from 'bun:test'
import { ANALYTICS_PERIODS, analyticsHour } from '../src/admin/analyticsData'

test('Analytics offers a one-day period before the longer periods', () => {
  expect(ANALYTICS_PERIODS).toEqual([[1, '1 day'], [3, '3 days'], [7, '7 days'], [30, '30 days'], [90, '90 days']])
})

test('Analytics labels hourly bars in Pacific Time', () => {
  expect(analyticsHour('2026-12-22T08:00:00Z')).toBe('12 AM')
  expect(analyticsHour('2026-12-22T20:00:00Z')).toBe('12 PM')
  expect(analyticsHour('2026-12-22T21:00:00Z')).toBe('1 PM')
})

test('Analytics hourly labels handle daylight saving time and unavailable values', () => {
  expect(analyticsHour('2026-07-22T07:00:00Z')).toBe('12 AM')
  expect(analyticsHour('2026-07-22T19:00:00Z')).toBe('12 PM')
  expect(analyticsHour('not a timestamp')).toBe('—')
})
