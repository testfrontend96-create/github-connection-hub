import { describe, expect, it, vi } from 'vitest'
vi.mock('../integrations/supabase/client', () => ({ supabase: {} }))
import { agentLabel, countryCodesFor, countryName, logSearchTerm, timezoneConflict } from './TrafficLog'
import { countryForTimezone } from '../lib/timezoneCountry'

describe('Traffic Log helpers', () => {
  it('names browsers, devices and crawlers', () => {
    expect(agentLabel('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36')).toBe('Chrome 131 · Windows')
    expect(agentLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Version/18.0 Mobile Safari/604')).toBe('Safari 18 · iPhone')
    expect(agentLabel('Mozilla/5.0 (compatible; GPTBot/1.0)')).toBe('GPTBot')
    expect(agentLabel(null)).toBe('No browser name')
  })
  it('keeps search text from altering the filter', () => {
    expect(logSearchTerm(' 203.0.113.9 ')).toBe('203.0.113.9')
    expect(logSearchTerm('a,b)%c')).toBe('a b  c')
  })
  it('writes countries out in full and finds them by name', () => {
    expect(countryName('US')).toBe('United States')
    expect(countryName('ec')).toBe('Ecuador')
    expect(countryName(null)).toBe('')
    expect(countryCodesFor('united states')).toContain('US')
    expect(countryCodesFor('us')).toEqual([])
  })
  it('names the country a time zone belongs to', () => {
    expect(countryForTimezone('Asia/Shanghai')).toBe('CN')
    expect(countryForTimezone('america/los_angeles')).toBe('US')
    expect(countryForTimezone('Europe/Berlin')).toBe('DE')
    expect(countryForTimezone('')).toBe('')
    expect(countryForTimezone(null)).toBe('')
    expect(countryForTimezone('Mars/Olympus_Mons')).toBe('')
  })
  it('flags a location whose time zone points somewhere else', () => {
    expect(timezoneConflict({ country: 'US', timezone: 'Asia/Shanghai' })).toBe('CN')
    expect(timezoneConflict({ country: 'us', timezone: 'Asia/Shanghai' })).toBe('CN')
    expect(timezoneConflict({ country: 'CN', timezone: 'Asia/Shanghai' })).toBe('')
    expect(timezoneConflict({ country: 'US', timezone: 'America/New_York' })).toBe('')
    expect(timezoneConflict({ country: null, timezone: 'Asia/Shanghai' })).toBe('')
    expect(timezoneConflict({ country: 'US', timezone: null })).toBe('')
    expect(countryName(timezoneConflict({ country: 'US', timezone: 'Asia/Shanghai' }))).toBe('China')
  })
})
