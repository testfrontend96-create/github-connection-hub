import { describe, expect, it } from 'vitest'
import { legacyFilterLink } from './trafficSource'

describe('Old-site Blog filter links', () => {
  it.each(['?categories=443%2C512%2C87', '?categories=443,512', '?categories=443', '?page=2&categories=12%2C9'])('recognizes %s', search => {
    expect(legacyFilterLink(search)).toBe(true)
  })
  it.each(['', '?q=sleep', '?topic=longevity', '?categories=', '?categories=sleep', '?categories=443,sleep', '?utm_source=instagram'])('leaves %s to the normal source categories', search => {
    expect(legacyFilterLink(search)).toBe(false)
  })
})
