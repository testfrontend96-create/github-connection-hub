import { describe, expect, it } from 'bun:test'
import { BRAND_FAVICON, PODCAST_FAVICON, faviconFor } from '../src/lib/favicon'

describe('Browser tab icon', () => {
  it('uses the podcast mark on the podcast directory', () => {
    expect(faviconFor('/podcast')).toBe(PODCAST_FAVICON)
  })

  it('uses the podcast mark on an episode page', () => {
    expect(faviconFor('/podcast/your-energy-creates-your-results')).toBe(PODCAST_FAVICON)
  })

  it('keeps the Biohackers World mark on every other page', () => {
    expect(faviconFor('/')).toBe(BRAND_FAVICON)
    expect(faviconFor('/blog')).toBe(BRAND_FAVICON)
    expect(faviconFor('/articles/test_longevity')).toBe(BRAND_FAVICON)
    expect(faviconFor('/knowledge-base')).toBe(BRAND_FAVICON)
    expect(faviconFor('/knowledge/apob')).toBe(BRAND_FAVICON)
    expect(faviconFor('/biohackers')).toBe(BRAND_FAVICON)
    expect(faviconFor('/social')).toBe(BRAND_FAVICON)
    expect(faviconFor('/admin')).toBe(BRAND_FAVICON)
  })

  it('does not treat a page whose path merely starts with podcast as the podcast', () => {
    expect(faviconFor('/podcasting-guide')).toBe(BRAND_FAVICON)
  })
})
