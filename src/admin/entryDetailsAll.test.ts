import { describe, expect, it } from 'vitest'
import { builtInEntryBody, provideWholeEntries } from './entryDetailsAll'
import { loadBuiltInEntry } from '../lib/entryDetails'
import { KINDS } from '../lib/contentKinds'

describe('built-in Insights entry bodies', () => {
  it('gives Admin the same body and key facts the entry page loads on demand', async () => {
    const onDemand = await loadBuiltInEntry('hrv')
    expect(onDemand?.['blocks'].length).toBeGreaterThan(1)
    expect(onDemand?.['keyFacts'].length).toBeGreaterThan(0)
    expect(builtInEntryBody('hrv')).toEqual(onDemand)
    expect(builtInEntryBody('no-such-entry')).toBeUndefined()
    expect(await loadBuiltInEntry('no-such-entry')).toBeNull()
  })

  it('puts every built-in entry whole into the list Admin edits', () => {
    expect(KINDS.entity.base()[0]?.['blocks']).toBeUndefined()
    provideWholeEntries()
    const entries = KINDS.entity.base()
    expect(entries.length).toBeGreaterThan(90)
    for (const e of entries) {
      expect(e['blocks'].length).toBeGreaterThan(1)
      expect(Array.isArray(e['keyFacts'])).toBe(true)
    }
  })
})
