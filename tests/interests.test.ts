import { test, expect } from 'bun:test'
import { analyticsPath, analyticsSectionLabel, analyticsSections } from '../src/admin/analyticsData'
import { timeTarget } from '../src/lib/viewTarget'

test('Saved Interest statistics link to the new URL without changing totals', () => {
  const page = { kind: 'problem', slug: 'low-energy', views: 12, visits: 3, median_seconds: 30, total_seconds: 90, last_view: null }
  expect(analyticsPath(page.kind, page.slug)).toBe('/interests/low-energy')
  expect(analyticsSectionLabel(page)).toBe('Interests')
  expect(analyticsSections([page])).toContainEqual({ kind: 'problem', label: 'Interests', views: 12, pages: 1, seconds: 90 })
  expect(timeTarget('/interests/low-energy')).toEqual({ kind: 'problem', slug: 'low-energy' })
  expect(timeTarget('/problems/low-energy')).toBeNull()
})