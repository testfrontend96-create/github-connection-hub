import { describe, it, expect } from 'bun:test'
import { SEARCH_LISTING_OPEN, SITE_ORIGIN, absoluteUrl, robotsFor, isoDuration, pageSeo, seoDescription, seoTitle, shareImage, sitemapEntries, sitemapXml } from '../src/lib/seo'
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
    expect(seo.jsonLd[0].mainEntityOfPage).toBe(`https://www.biohackers.world/hub/articles/${a.slug}`)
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
    expect(sitemapXml([{ path: '/blog', lastmod: '2026-12-08' }])).toContain('<loc>https://www.biohackers.world/hub/blog</loc><lastmod>2026-12-08</lastmod>')
  })
})

describe('public addresses', () => {
  const urls = (value: unknown): string[] => {
    if (typeof value === 'string') return /^https?:/.test(value) ? [value] : []
    if (Array.isArray(value)) return value.flatMap(urls)
    if (value && typeof value === 'object') return Object.values(value).flatMap(urls)
    return []
  }
  it('puts every page on the www host under /hub exactly once', () => {
    expect(SITE_ORIGIN).toBe('https://www.biohackers.world')
    expect(absoluteUrl('/')).toBe('https://www.biohackers.world/hub')
    expect(absoluteUrl('/blog')).toBe('https://www.biohackers.world/hub/blog')
    expect(absoluteUrl('/blog/')).toBe('https://www.biohackers.world/hub/blog')
    expect(absoluteUrl(`/articles/${articles[0].slug}`)).toBe(`https://www.biohackers.world/hub/articles/${articles[0].slug}`)
    expect(absoluteUrl(`/podcast/${episodes[0].slug}`)).toBe(`https://www.biohackers.world/hub/podcast/${episodes[0].slug}`)
    // Canonical and og:url are absoluteUrl(seo.path); the path itself never carries the mount.
    for (const path of ['/', '/blog', '/podcast', '/knowledge-base', `/articles/${articles[0].slug}`, `/podcast/${episodes[0].slug}`]) {
      const seo = pageSeo(path)
      expect(seo.path.startsWith('/hub')).toBe(false)
      expect(absoluteUrl(seo.path).match(/\/hub(?=\/|$)/g)).toHaveLength(1)
    }
  })
  it('keeps structured data inside the Hub and leaves the main website and outside links alone', () => {
    const article = pageSeo(`/articles/${articles[0].slug}`).jsonLd
    const episode = pageSeo(`/podcast/${episodes[0].slug}`).jsonLd
    expect(article[1].itemListElement.map((x: any) => x.item)).toEqual([
      'https://www.biohackers.world/hub', 'https://www.biohackers.world/hub/blog', `https://www.biohackers.world/hub/articles/${articles[0].slug}`,
    ])
    expect(episode[0].url).toBe(`https://www.biohackers.world/hub/podcast/${episodes[0].slug}`)
    expect(episode[0].partOfSeries.url).toBe('https://www.biohackers.world/hub/podcast')
    expect(article[0].publisher.url).toBe('https://www.biohackers.world')
    const pictures = [pageSeo(`/articles/${articles[0].slug}`).image, pageSeo(`/podcast/${episodes[0].slug}`).image]
    for (const url of urls([article, episode]).filter((u) => !pictures.includes(u) && u.startsWith(SITE_ORIGIN) && u !== SITE_ORIGIN)) {
      expect(url.startsWith('https://www.biohackers.world/hub')).toBe(true)
      expect(url.includes('/hub/hub')).toBe(false)
      expect(url.includes('biohackinghub')).toBe(false)
    }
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
