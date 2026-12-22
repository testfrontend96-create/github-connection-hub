import { test, expect } from 'bun:test'
import { adminTabFromParams, adminTabParams } from './navigation.ts'

test('each Admin page survives URL serialization and reload', () => {
  for (const tab of ['home', 'analytics', 'history', 'inbox', 'admins', 'article', 'episode', 'topic', 'entity', 'howto', 'faq', 'biohacker', 'report']) {
    const params = adminTabParams(new URLSearchParams(), tab)
    expect(adminTabFromParams(new URLSearchParams(params.toString()))).toBe(tab)
  }
})

test('navigation retains existing filters and pagination without mutating its input', () => {
  const params = new URLSearchParams('tab=history&section=blog&analyticsPage=2')
  expect(adminTabParams(params, 'analytics').toString()).toBe('tab=analytics&section=blog&analyticsPage=2')
  expect(params.get('tab')).toBe('history')
})

test('leaving Hub closes its feature picker, and returning opens the Hub page', () => {
  const analytics = adminTabParams(new URLSearchParams('feature=lead'), 'analytics')
  expect(analytics.has('feature')).toBe(false)
  const home = adminTabParams(analytics, 'home')
  expect(home.has('tab')).toBe(false)
  expect(adminTabFromParams(home)).toBe('home')
})

test('missing and invalid page values fall back to Hub', () => {
  expect(adminTabFromParams(new URLSearchParams())).toBe('home')
  expect(adminTabFromParams(new URLSearchParams('tab=invalid'))).toBe('home')
})