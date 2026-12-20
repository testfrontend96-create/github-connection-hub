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
test('Popular uses the most opened available Instagram post, not the newest', () => {
  expect(resolveSocialHero(posts, { mode: 'popular' }, ['missing', 'older', 'newest'])?.id).toBe('older')
})
test('Popular falls back to Latest when no imported post has openings', () => {
  expect(resolveSocialHero(posts, { mode: 'popular' }, [])?.id).toBe('newest')
  expect(resolveSocialHero(posts, { mode: 'popular' }, ['missing'])?.id).toBe('newest')
  expect(resolveSocialHero([], { mode: 'popular' }, ['missing'])).toBeUndefined()
})
test('Latest and selected choices ignore popularity', () => {
  expect(resolveSocialHero(posts, { mode: 'latest' }, ['older'])?.id).toBe('newest')
  expect(resolveSocialHero(posts, { mode: 'pinned', postId: 'older' }, ['newest'])?.id).toBe('older')
})
test('Popular remains unpublished until Publish changes and can be discarded', () => {
  const base = [{ key: 'social_hero', value: { mode: 'latest' } }]
  const changes = stageChange([], { table: 'site_settings', key: 'social_hero', operation: 'upsert', value: { mode: 'popular' } })
  expect(overlayRows(base, changes, 'site_settings')[0].value.mode).toBe('popular')
  expect(base[0].value.mode).toBe('latest')
  expect(overlayRows(base, [], 'site_settings')).toEqual(base)
})
test('Social choice stays staged until save and discard restores the published choice', () => {
  const base = [{ key: 'social_hero', value: { mode: 'latest' } }]
  const changes = stageChange([], { table: 'site_settings', key: 'social_hero', operation: 'upsert', value: { mode: 'pinned', postId: 'older' } })
  expect(overlayRows(base, changes, 'site_settings')[0].value.postId).toBe('older')
  expect(base[0].value.mode).toBe('latest')
  expect(overlayRows(base, [], 'site_settings')).toEqual(base)
})