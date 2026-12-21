import { test, expect } from 'bun:test'
import { stageChange, overlayRows } from './draftState.ts'
import { startHereValue, resolveHero } from '../lib/homeSelection.ts'
test('Start here defaults select every existing problem chip', () => {
  expect(startHereValue(undefined, ['poor-sleep', 'brain-fog']).chips).toEqual(['poor-sleep', 'brain-fog'])
})
test('Explicit chip selections survive including no chips', () => {
  expect(startHereValue({ chips: [] }, ['poor-sleep']).chips).toEqual([])
})
test('Staged changes do not mutate the published rows and discard restores them', () => {
  const rows = [{ slot: 'lead', mode: 'latest' }]
  const draft = stageChange([], { table: 'home_features', key: 'lead', operation: 'upsert', value: { slot: 'lead', mode: 'pinned' } })
  expect(overlayRows(rows, draft, 'home_features')[0].mode).toBe('pinned')
  expect(rows[0].mode).toBe('latest')
  expect(overlayRows(rows, [], 'home_features')).toEqual(rows)
})
test('Repeated edits create one pending change per item', () => {
  const c = { table: 'home_features', key: 'lead', operation: 'upsert', value: { slot: 'lead', mode: 'latest' } }
  expect(stageChange(stageChange([], c), { ...c, value: { slot: 'lead', mode: 'pinned' } }).length).toBe(1)
})
test('Latest to Popular to Latest cancels the pending hero change', () => {
  const published = { table: 'home_features', key: 'lead', operation: 'upsert', value: { slot: 'lead', mode: 'latest', item_kind: null, item_slug: null } }
  const popular = { ...published, value: { ...published.value, mode: 'popular' } }
  const changes = stageChange([], popular, published)
  expect(changes).toHaveLength(1)
  expect(stageChange(changes, published, published)).toEqual([])
})
test('Reverting one card preserves another card’s pending edit', () => {
  const published = { table: 'home_features', key: 'blog', operation: 'upsert', value: { slot: 'blog', mode: 'latest' } }
  const other = { ...published, key: 'podcast', value: { slot: 'podcast', mode: 'popular' } }
  const changes = stageChange([other], { ...published, value: { slot: 'blog', mode: 'popular' } }, published)
  expect(stageChange(changes, published, published)).toEqual([other])
})
test('Social Popular reverted to Latest cancels its pending change', () => {
  const published = { table: 'site_settings', key: 'social_hero', operation: 'upsert', value: { mode: 'latest' } }
  const changes = stageChange([], { ...published, value: { mode: 'popular' } }, published)
  expect(changes).toHaveLength(1)
  expect(stageChange(changes, published, published)).toEqual([])
})
test('Restoring form values ignores object key order but preserves genuine nested edits', () => {
  const published = { table: 'content_items', kind: 'article', key: 'a', operation: 'upsert', value: { slug: 'a', visible: true, data: { title: 'Original', topics: ['sleep'] } } }
  const edit = { ...published, value: { ...published.value, data: { ...published.value.data, title: 'Changed' } } }
  expect(stageChange([], edit, published)).toHaveLength(1)
  expect(stageChange([edit], { ...published, value: { data: { topics: ['sleep'], title: 'Original' }, visible: true, slug: 'a' } }, published)).toEqual([])
})
test('Visibility and display order reverted to published values cancel', () => {
  const published = { table: 'content_items', kind: 'social', key: 'a', operation: 'upsert', value: { slug: 'a', visible: true, sort: 2 } }
  for (const patch of [{ visible: false }, { sort: 0 }]) {
    const edit = { ...published, value: { ...published.value, ...patch } }
    expect(stageChange([], edit, published)).toHaveLength(1)
    expect(stageChange([edit], published, published)).toEqual([])
  }
})
test('Creating then deleting an unpublished item cancels, deleting a saved item does not', () => {
  const absent = { table: 'content_items', kind: 'social', key: 'a', operation: 'delete' }
  const created = { ...absent, operation: 'upsert', value: { slug: 'a', data: { title: 'New' } } }
  expect(stageChange([created], absent, absent)).toEqual([])
  expect(stageChange([], absent, created)).toEqual([absent])
})
test('Inactive featured identities do not create net changes in Latest mode', () => {
  const published = { table: 'home_features', key: 'lead', operation: 'upsert', value: { slot: 'lead', mode: 'latest', item_kind: 'article', item_slug: 'old' } }
  expect(stageChange([], { ...published, value: { ...published.value, item_kind: null, item_slug: null } }, published)).toEqual([])
  expect(stageChange([], { ...published, value: { ...published.value, mode: 'pinned', item_slug: 'new' } }, published)).toHaveLength(1)
})
test('Each hero slot can explicitly select a blog article or podcast episode', () => {
  const lists = { article: [{ slug: 'blog-a' }], episode: [{ slug: 'episode-a' }] }
  for (const slot of ['lead', 'blog', 'podcast']) for (const kind of ['article', 'episode']) {
    const slug = lists[kind][0].slug
    expect(resolveHero([{ slot, mode: 'pinned', item_kind: kind, item_slug: slug }], lists, {})[slot].slug).toBe(slug)
  }
})