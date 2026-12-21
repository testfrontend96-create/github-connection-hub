import { test, expect } from 'bun:test'
import { dragSocialPlatform, sortSocialPlatforms } from '../src/lib/socialOrder'
import { startHereValue } from '../src/lib/homeSelection'
import { overlayRows, stageChange, type DraftChange } from '../src/admin/draftState'

const problems = [{ slug: 'sleep', name: 'Sleep' }, { slug: 'energy', name: 'Energy' }, { slug: 'focus', name: 'Focus' }]
test('Problem dragging stages display order; discard restores saved order', () => {
  const rows = problems.map((p, sort) => ({ kind: 'problem', slug: p.slug, sort, data: {}, visible: true, deleted: false }))
  let changes: DraftChange[] = []
  dragSocialPlatform(problems, 'focus', 'sleep').forEach((item, sort) => {
    changes = stageChange(changes, { table: 'content_items', kind: 'problem', key: item.slug, operation: 'upsert', value: { ...rows.find(r => r.slug === item.slug), sort } })
  })
  expect(sortSocialPlatforms(problems, overlayRows(rows, changes, 'content_items', 'problem')).map(p => p.slug)).toEqual(['focus', 'sleep', 'energy'])
  expect(sortSocialPlatforms(problems, overlayRows(rows, [], 'content_items', 'problem')).map(p => p.slug)).toEqual(['sleep', 'energy', 'focus'])
})
test('Interest card follows problem order without changing its selected problems or text', () => {
  expect(startHereValue({ title: 'My heading', body: 'My text', chips: ['sleep', 'focus'] }, ['focus', 'energy', 'sleep'])).toEqual({ title: 'My heading', body: 'My text', chips: ['focus', 'sleep'] })
  expect(startHereValue(undefined, ['focus', 'sleep']).chips).toEqual(['focus', 'sleep'])
  expect(startHereValue({ chips: [] }, ['sleep']).chips).toEqual([])
})
