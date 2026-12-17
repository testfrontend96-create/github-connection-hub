import { describe, expect, it } from 'bun:test'
import { KINDS, defaultContentVisibility } from '../src/lib/contentKinds'
import { mergeRows } from '../src/lib/overrides'
import { reports, feed, entities } from '../src/lib/data'
import { stageChange, overlayRows } from '../src/admin/draftState'
import type { ContentRow } from '../src/lib/remote'
import { historyUndoValue } from '../src/admin/History'

const base = KINDS.report.base()
const merge = (rows: ContentRow[], admin = false) => mergeRows(base, rows, KINDS.report.key, admin, defaultContentVisibility('report'))
const row = (visible: boolean, deleted = false): ContentRow => ({ kind: 'report', slug: base[0].slug, data: { title: 'Edited report', stats: [{ v: '42%', l: 'Test figure' }] }, visible, deleted, sort: null })

describe('Reports visibility and staged publishing', () => {
  it('keeps all existing reports in Admin but hidden from public content by default', () => {
    expect(base.length).toBe(3)
    expect(merge([])).toEqual([])
    expect(merge([], true)).toHaveLength(3)
    expect(merge([], true).every(x => !x._visible)).toBe(true)
    expect(reports).toEqual([])
    expect(feed().some(x => x.k === 'report')).toBe(false)
    expect(entities.every(x => x._reports.length === 0)).toBe(true)
  })
  it('editing a hidden report does not show it and new reports start hidden', () => {
    expect(defaultContentVisibility('report')).toBe(false)
    expect(merge([row(false)])).toEqual([])
    const created = { ...row(defaultContentVisibility('report')), slug: 'new-report' }
    expect(merge([created])).toEqual([])
    expect(merge([created], true).find(x => x._slug === 'new-report')?._visible).toBe(false)
  })
  it('requires a saved visibility change; drafts and discard leave the public list unchanged', () => {
    const saved = [row(false)]
    const shown = row(true)
    const changes = stageChange([], { table: 'content_items', kind: 'report', key: shown.slug, operation: 'upsert', value: shown })
    expect(merge(overlayRows(saved, changes, 'content_items', 'report'))[0].title).toBe('Edited report')
    expect(merge(saved)).toEqual([])
    expect(merge(overlayRows(saved, [], 'content_items', 'report'))).toEqual([])
    expect(merge([shown])[0].stats).toEqual([{ v: '42%', l: 'Test figure' }])
  })
  it('hiding or deleting a published report removes it again', () => {
    expect(merge([row(true)])).toHaveLength(1)
    expect(merge([row(false)])).toEqual([])
    expect(merge([row(true, true)])).toEqual([])
  })
  it('does not change the visibility default of other content', () => {
    expect(defaultContentVisibility('article')).toBe(true)
    expect(mergeRows([{ slug: 'article' }], [], x => x.slug)[0]._visible).toBe(true)
  })
  it('restoring a deleted report through History keeps it hidden', () => {
    const before = row(true)
    expect(historyUndoValue({ kind: 'report', before, after: null }).visible).toBe(false)
    expect(historyUndoValue({ kind: 'report', before, after: row(true, true) }).visible).toBe(false)
    expect(historyUndoValue({ kind: 'report', before, after: row(false) }).visible).toBe(true)
    expect(historyUndoValue({ kind: 'article', before, after: null })).toEqual(before)
  })
})