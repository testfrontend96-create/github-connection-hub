import { describe, expect, it, vi } from 'vitest'
vi.mock('../integrations/supabase/client', () => ({ supabase: {} }))
import { agentLabel, logSearchTerm } from './TrafficLog'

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
})
