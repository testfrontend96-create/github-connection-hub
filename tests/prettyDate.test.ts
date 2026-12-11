import { describe, expect, it } from 'bun:test'
import { pretty, entities } from '../src/lib/data'

describe('dates on pages', () => {
  it('formats a saved date', () => expect(pretty('2026-08-25')).toBe('Aug 25, 2026'))
  it('shows nothing instead of failing when an entry has no date', () => {
    expect(pretty(undefined)).toBe('')
    expect(pretty('')).toBe('')
    expect(pretty('not a date')).toBe('')
  })
  it('every Knowledge Base entry has a defined date value', () => {
    for (const e of entities) expect(typeof e.updated).toBe('string')
  })
})
