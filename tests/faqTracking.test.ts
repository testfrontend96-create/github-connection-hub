import { describe, expect, test } from 'bun:test'
import { canTrackFaqOpen } from '../src/lib/faqTracking'

describe('FAQ opening eligibility', () => {
  const agent = 'Mozilla/5.0 Chrome/131.0 Safari/537.36'
  test('counts human openings on public pages', () => {
    expect(canTrackFaqOpen('What is biohacking?', '/', agent, false, false)).toBe(true)
    expect(canTrackFaqOpen('Question', '/articles/example', agent, false, false)).toBe(true)
  })
  test('excludes automated visitors and editor previews', () => {
    expect(canTrackFaqOpen('Question', '/', 'Googlebot', false, false)).toBe(false)
    expect(canTrackFaqOpen('Question', '/', agent, true, false)).toBe(false)
    expect(canTrackFaqOpen('Question', '/', agent, false, true)).toBe(false)
    expect(canTrackFaqOpen('Question', '/admin', agent, false, false)).toBe(false)
  })
  test('rejects empty or oversized questions and non-public paths', () => {
    expect(canTrackFaqOpen('  ', '/', agent, false, false)).toBe(false)
    expect(canTrackFaqOpen('x'.repeat(501), '/', agent, false, false)).toBe(false)
    expect(canTrackFaqOpen('Question', 'https://example.com', agent, false, false)).toBe(false)
  })
})