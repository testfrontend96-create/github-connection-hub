import { describe, expect, it } from 'bun:test'
import { heroLayoutValue } from '../src/lib/homeSelection'
import { stageChange, type DraftChange } from '../src/admin/draftState'

describe('Hub hero background', () => {
  it('retains the full background until heading-only is explicitly selected', () => {
    expect(heroLayoutValue()).toEqual({ headingOnly: false })
    expect(heroLayoutValue({})).toEqual({ headingOnly: false })
    expect(heroLayoutValue({ headingOnly: true })).toEqual({ headingOnly: true })
  })
  it('stages the layout and cancels a toggle reverted to its published state', () => {
    for (const headingOnly of [false, true]) {
      const published: DraftChange = { table: 'site_settings', key: 'hero_layout', operation: 'upsert', value: { headingOnly } }
      const changed = { ...published, value: { headingOnly: !headingOnly } }
      const pending = stageChange([], changed, published)
      expect(pending).toEqual([changed])
      expect(stageChange(pending, published, published)).toEqual([])
    }
  })
})