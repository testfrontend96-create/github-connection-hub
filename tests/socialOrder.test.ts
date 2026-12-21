import { test, expect } from 'bun:test'
import { sortSocialPlatforms, moveSocialPlatform, dragSocialPlatform } from '../src/lib/socialOrder'
import { mergeRows, keyOf } from '../src/lib/overrides'
import { overlayRows, stageChange, type DraftChange } from '../src/admin/draftState'

const base = [{ name: 'Instagram', url: 'https://instagram.com' }, { name: 'Facebook' }, { name: 'X' }]
test('Platforms retain the current order until explicitly ranked; new platforms append', () => {
  expect(sortSocialPlatforms(base, [])).toEqual(base)
  expect(sortSocialPlatforms(base, [{ slug: 'x', sort: 0 }, { slug: 'instagram', sort: 1 }]).map(x => x.name)).toEqual(['X', 'Instagram', 'Facebook'])
})
test('Up and down controls move one position and do not move beyond either boundary', () => {
  expect(moveSocialPlatform(base, 'facebook', -1).map(x => x.name)).toEqual(['Facebook', 'Instagram', 'X'])
  expect(moveSocialPlatform(base, 'facebook', 1).map(x => x.name)).toEqual(['Instagram', 'X', 'Facebook'])
  expect(moveSocialPlatform(base, 'instagram', -1)).toBe(base)
  expect(moveSocialPlatform(base, 'x', 1)).toBe(base)
  expect(moveSocialPlatform(base, 'missing', 1)).toBe(base)
})
test('Staged order preserves saved edits and visibility; discard restores public order', () => {
  const rows = [{ kind: 'social', slug: 'facebook', data: { handle: '@edited' }, visible: false, deleted: false, sort: null }]
  const merged = mergeRows(base, rows, x => keyOf(x.name), true)
  let changes: DraftChange[] = []
  moveSocialPlatform(merged, 'facebook', -1).forEach((item, sort) => {
    const before = rows.find(row => row.slug === item._slug)
    changes = stageChange(changes, { table: 'content_items', kind: 'social', key: item._slug, operation: 'upsert', value: { kind: 'social', slug: item._slug, data: {}, visible: true, deleted: false, ...before, sort } })
  })
  const staged = overlayRows(rows, changes, 'content_items', 'social')
  expect(sortSocialPlatforms(merged, staged).map(x => x.name)).toEqual(['Facebook', 'Instagram', 'X'])
  expect(staged.find(row => row.slug === 'facebook')).toMatchObject({ data: { handle: '@edited' }, visible: false })
  expect(sortSocialPlatforms(merged, overlayRows(rows, [], 'content_items', 'social')).map(x => x.name)).toEqual(['Instagram', 'Facebook', 'X'])
  const publicItems = mergeRows(base, staged, x => keyOf(x.name))
  expect(sortSocialPlatforms(publicItems, staged).map(x => x.name)).toEqual(['Instagram', 'X'])
  expect(publicItems[0].url).toBe('https://instagram.com')
})
test('Dragging can move across multiple rows in either direction without losing hidden items', () => {
  const platforms = [...base, { name: 'LinkedIn' }]
  expect(dragSocialPlatform(platforms, 'instagram', 'linkedin').map(x => x.name)).toEqual(['Facebook', 'X', 'LinkedIn', 'Instagram'])
  expect(dragSocialPlatform(platforms, 'linkedin', 'instagram').map(x => x.name)).toEqual(['LinkedIn', 'Instagram', 'Facebook', 'X'])
  expect(dragSocialPlatform(platforms, 'instagram', 'instagram')).toBe(platforms)
  expect(dragSocialPlatform(platforms, 'missing', 'facebook')).toBe(platforms)
  expect(dragSocialPlatform(platforms, 'instagram', 'missing')).toBe(platforms)
})
