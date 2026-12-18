import { describe, expect, test } from 'bun:test'
import { canTrackInstagramOpen } from '../src/lib/instagramTracking'

describe('Instagram Hub opening eligibility', () => {
  const agent = 'Mozilla/5.0 Chrome/131.0 Safari/537.36'
  test('normal visitors can open mixed-case Instagram post IDs', () => {
    expect(canTrackInstagramOpen('DhEJD5rE2aE', agent, false, false)).toBe(true)
  })
  test('recognisable bots and automated browsers do not count', () => {
    expect(canTrackInstagramOpen('DhEJD5rE2aE', 'Googlebot', false, false)).toBe(false)
    expect(canTrackInstagramOpen('DhEJD5rE2aE', agent, true, false)).toBe(false)
  })
  test('editor previews do not count', () => {
    expect(canTrackInstagramOpen('DhEJD5rE2aE', agent, false, true)).toBe(false)
  })
})