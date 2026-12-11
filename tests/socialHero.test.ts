import { test, expect } from 'bun:test'
import { resolveSocialHero } from '../src/lib/homeSelection'
import { stageChange, overlayRows } from '../src/admin/draftState'

const posts = [{ id: 'older', timestamp: '2026-12-10' }, { id: 'newest', timestamp: '2026-12-11' }]
test('Social card defaults to the latest imported post', () => {
  expect(resolveSocialHero(posts)?.id).toBe('newest')
})
test('Social card uses the selected post and falls back if unavailable', () => {
  expect(resolveSocialHero(posts, { mode: 'pinned', postId: 'older' })?.id).toBe('older')
  expect(resolveSocialHero(posts, { mode: 'pinned', postId: 'missing' })?.id).toBe('newest')
})
test('Social choice stays staged until save and discard restores the published choice', () => {
  const base = [{ key: 'social_hero', value: { mode: 'latest' } }]
  const changes = stageChange([], { table: 'site_settings', key: 'social_hero', operation: 'upsert', value: { mode: 'pinned', postId: 'older' } })
  expect(overlayRows(base, changes, 'site_settings')[0].value.postId).toBe('older')
  expect(base[0].value.mode).toBe('latest')
  expect(overlayRows(base, [], 'site_settings')).toEqual(base)
})