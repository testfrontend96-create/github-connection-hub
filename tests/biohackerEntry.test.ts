import { describe, expect, it } from 'bun:test'
import { biohackerEntryName, isOpenBiohacker, sortBiohackerEntries } from '../src/lib/biohackerEntry'
import { stageChange, type DraftChange } from '../src/admin/draftState'

describe('Open Biohackers entries', () => {
  it('keeps Open placeholders at the end of both alphabetical orders without sorting them', () => {
    const entries = [{ name: 'Zoe', open: true }, { name: 'Zara' }, { name: 'Adam', open: true }, { name: 'Alice' }, { name: 'Morgan' }]
    const key = (entry: { name: string }) => entry.name.toLowerCase()
    expect(sortBiohackerEntries(entries, 'az', key).map(x => x.name)).toEqual(['Alice', 'Morgan', 'Zara', 'Zoe', 'Adam'])
    expect(sortBiohackerEntries(entries, 'za', key).map(x => x.name)).toEqual(['Zara', 'Morgan', 'Alice', 'Zoe', 'Adam'])
    expect(entries.map(x => x.name)).toEqual(['Zoe', 'Zara', 'Adam', 'Alice', 'Morgan'])
  })
  it('only displays Open for entries explicitly marked Open', () => {
    expect(biohackerEntryName({ name: 'Jane Smith', open: true })).toBe('Open')
    expect(isOpenBiohacker({ open: true })).toBe(true)
    for (const open of [undefined, false, 'true']) {
      expect(isOpenBiohacker({ open })).toBe(false)
      expect(biohackerEntryName({ name: 'Jane Smith', open })).toBe('Jane Smith')
    }
  })
  it('preserves the profile and cancels a reverted Open change', () => {
    const profile = { name: 'Jane Smith', image: 'photo.webp', title: 'Researcher', open: false }
    const published: DraftChange = { table: 'content_items', kind: 'biohacker', key: 'jane-smith', operation: 'upsert', value: { data: profile } }
    const changed = { ...published, value: { data: { ...profile, open: true } } }
    const pending = stageChange([], changed, published)
    expect(pending[0].value.data).toEqual({ ...profile, open: true })
    expect(stageChange(pending, published, published)).toEqual([])
    expect(profile.name).toBe('Jane Smith')
  })
  it('treats omitted Open as false for saved and effective built-in baselines', () => {
    for (const profile of [{ name: 'Jane Smith' }, { name: 'Jane Smith', title: 'Researcher', slug: 'jane-smith' }]) {
      const published: DraftChange = { table: 'content_items', kind: 'biohacker', key: 'jane-smith', operation: 'upsert', value: { data: profile } }
      const pending = stageChange([], { ...published, value: { data: { ...profile, open: true } } }, published)
      expect(stageChange(pending, { ...published, value: { data: { ...profile, open: false } } }, published)).toEqual([])
      expect(stageChange(pending, { ...published, value: { data: { ...profile, name: 'New name', open: false } } }, published)).toHaveLength(1)
    }
  })
  it('retains false when changing a published Open profile to normal', () => {
    const published: DraftChange = { table: 'content_items', kind: 'biohacker', key: 'jane-smith', operation: 'upsert', value: { data: { name: 'Jane Smith', open: true } } }
    const changed = { ...published, value: { data: { name: 'Jane Smith', open: false } } }
    expect(stageChange([], changed, published)).toEqual([changed])
  })
})