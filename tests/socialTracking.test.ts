import { describe, expect, test } from 'bun:test'
import { canTrackSocialOpen, socialPlatformId } from '../src/lib/socialTracking'

describe('Social platform Hub opening eligibility', () => {
  const agent = 'Mozilla/5.0 Chrome/131.0 Safari/537.36'
  test('uses stable saved or built-in platform identifiers', () => {
    expect(socialPlatformId({ _slug: 'custom-instagram', slug: 'instagram', name: 'Instagram' })).toBe('custom-instagram')
    expect(socialPlatformId({ name: 'LinkedIn' })).toBe('linkedin')
  })
  test('normal visitors can open valid platform identifiers', () => {
    expect(canTrackSocialOpen('instagram', agent, false, false)).toBe(true)
    expect(canTrackSocialOpen('Not a slug', agent, false, false)).toBe(false)
  })
  test('recognisable bots, automation and editor previews do not count', () => {
    expect(canTrackSocialOpen('instagram', 'Googlebot', false, false)).toBe(false)
    expect(canTrackSocialOpen('instagram', agent, true, false)).toBe(false)
    expect(canTrackSocialOpen('instagram', agent, false, true)).toBe(false)
  })
})
