import { describe, it, expect } from 'bun:test'
import { SEARCH_LISTING_OPEN, SITE_ORIGIN, robotsFor, isoDuration, pageSeo, seoDescription, seoTitle, shareImage, sitemapEntries, sitemapXml } from '../src/lib/seo'
import { articles, episodes } from '../src/lib/data'

describe('page head data', () => {
  it('adds the brand to short titles and leaves long titles whole', () => {
    expect(seoTitle('Search')).toBe('Search | Biohacking Hub')
    const long = 'Menopause Biohacking: What Helps With Hot Flashes, Sleep, and Metabolism'
    expect(seoTitle(long)).toBe(long)
  })
  it('keeps descriptions within a search snippet', () => {
    const d = seoDescription('word '.repeat(80))
    expect(d.length).toBeLessThanOrEqual(160)
    expect(d.endsWith('…')).toBe(true)
    expect(seoDescription('  Short   text ')).toBe('Short text')
  })
  it('gives each article its own title, address, picture and markup', () => {
    const a = articles[0]
    const seo = pageSeo(`/articles/${a.slug}`)
    expect(seo.title).toContain(a.title.slice(0, 30))
    expect(seo.path).toBe(`/articles/${a.slug}`)
    expect(seo.noindex).toBeFalsy()
    expect(seo.image).toContain('w=1200&h=630')
    expect(seo.jsonLd[0]['@type']).toBe('BlogPosting')
    expect(seo.jsonLd[0].mainEntityOfPage).toBe(`${SITE_ORIGIN}/articles/${a.slug}`)
    expect(seo.jsonLd[1]['@type']).toBe('BreadcrumbList')
  })
  it('describes episodes as podcast episodes', () => {
    const p = episodes[0]
    const seo = pageSeo(`/podcast/${p.slug}`)
    expect(seo.jsonLd[0]['@type']).toBe('PodcastEpisode')
    expect(seo.description.length).toBeGreaterThan(20)
  })
  it('points filtered directory views at the directory itself', () => {
    expect(pageSeo('/knowledge-base', '?type=faq').path).toBe('/knowledge-base')
    expect(pageSeo('/blog/', '?topic=sleep').path).toBe('/blog')
  })
  it('keeps search, unknown pages and unsaved previews out of search engines', () => {
    expect(pageSeo('/search', '?q=hrv').noindex).toBe(true)
    expect(pageSeo('/articles/does-not-exist').noindex).toBe(true)
    expect(pageSeo('/nowhere').noindex).toBe(true)
    expect(pageSeo(`/articles/${articles[0].slug}`, '?preview=abc').noindex).toBe(true)
  })
  it('never shares signed or vector pictures', () => {
    expect(shareImage('https://x.test/a.png?token=secret')).toBeUndefined()
    expect(shareImage('/logo.svg')).toBeUndefined()
    expect(shareImage('/__l5e/assets-v1/id/cover.webp')).toContain('biohacking-hub.lovable.app%2F__l5e')
  })
  it('converts spoken durations', () => {
    expect(isoDuration('25 min')).toBe('PT25M')
    expect(isoDuration('1 hr 5 min')).toBe('PT1H5M')
    expect(isoDuration('')).toBeUndefined()
  })
  it('lists every article and episode once in the sitemap, without the admin or search', () => {
    const entries = sitemapEntries()
    const paths = entries.map((e) => e.path)
    expect(new Set(paths).size).toBe(paths.length)
    for (const a of articles) expect(paths).toContain(`/articles/${a.slug}`)
    for (const p of episodes) expect(paths).toContain(`/podcast/${p.slug}`)
    expect(paths.some((p) => p.startsWith('/admin') || p.startsWith('/search'))).toBe(false)
    expect(sitemapXml([{ path: '/blog', lastmod: '2026-12-08' }])).toContain(`<loc>${SITE_ORIGIN}/blog</loc><lastmod>2026-12-08</lastmod>`)
  })
})

describe('search listing hold', () => {
  it('keeps every page out of search engines until the public address is live', () => {
    expect(SEARCH_LISTING_OPEN).toBe(false)
    expect(robotsFor(false)).toBe('noindex, nofollow')
    expect(robotsFor(true)).toBe('noindex, nofollow')
  })
  it('lists pages again once opened, except the ones marked private', () => {
    expect(robotsFor(false, true)).toBeUndefined()
    expect(robotsFor(true, true)).toBe('noindex, follow')
  })
})
