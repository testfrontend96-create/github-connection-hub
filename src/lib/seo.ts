// Page titles, descriptions, sharing previews and search markup for every public page.
// One resolver maps a visited address to its head data, so pages stay unchanged.
import { A, E, EP, H, PR, T, articles, entities, episodes, hackers, problems, topics, type Any } from './data'
import articleAuthors from '../data/article-authors.json'
import { HUB_PATH } from './hubAddress'

/** Public host of the Hub; pages live under HUB_PATH on it (see absoluteUrl). */
export const SITE_ORIGIN = 'https://www.biohackers.world'
/** Where stored pictures are fetched from for share-sized renditions; stays on the app's own host. */
const ASSET_ORIGIN = 'https://biohacking-hub.lovable.app'
/** The Hub is live at its public address, so pages may be listed; false holds every page out of search engines again (restore the robots tag in index.html too). */
export const SEARCH_LISTING_OPEN = true
/** Robots value for a page, or undefined when it may be listed. */
export const robotsFor = (noindex?: boolean, open = SEARCH_LISTING_OPEN) => (!open ? 'noindex, nofollow' : noindex ? 'noindex, follow' : undefined)
export const SITE_NAME = 'Biohacking Hub'
export const PUBLISHER = 'Biohackers World'
export const PODCAST_NAME = 'Biohack Your World'
export const DEFAULT_TITLE = 'Biohacking Hub — Biohackers World'
export const DEFAULT_DESCRIPTION = 'Explore biohacking articles, podcasts, leading biohackers, and the evidence-focused Insights from Biohackers World.'

export type PageSeo = {
  title: string
  description: string
  /** Canonical path on the Hub, without filters or tracking parameters. */
  path: string
  type: 'website' | 'article' | 'profile'
  image?: string | undefined
  imageAlt?: string | undefined
  noindex?: boolean | undefined
  jsonLd: Record<string, any>[]
}

const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Brand suffix only while the whole title still fits a search result line. */
export function seoTitle(name: string): string {
  const base = clean(name)
  const full = `${base} | ${SITE_NAME}`
  return full.length <= 65 ? full : base
}

/** One search-snippet-sized sentence, cut at a word boundary. */
export function seoDescription(text: unknown, max = 160): string {
  const s = clean(text)
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  const at = cut.lastIndexOf(' ')
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, '')}…`
}

/** Public address of a Hub page (router path without the mount prefix); the prefix is added exactly once, here. */
export const absoluteUrl = (path: string) => `${SITE_ORIGIN}${HUB_PATH}${path === '/' ? '' : path.replace(/\/+$/, '')}`

/** The page's own picture as a 1200×630 share-sized rendition; signed or unusable links give none. */
export function shareImage(source?: string): string | undefined {
  if (!source || /^(?:data|blob):/i.test(source)) return undefined
  let url: URL
  try { url = new URL(source, ASSET_ORIGIN) } catch { return undefined }
  if (!/^https?:$/.test(url.protocol) || /\.svg$/i.test(url.pathname)) return undefined
  if (url.searchParams.has('token') || [...url.searchParams.keys()].some((k) => /signature|credential/i.test(k))) return undefined
  if (url.hostname === 'images.weserv.nl') {
    const inner = url.searchParams.get('url')
    if (!inner) return undefined
    return `https://images.weserv.nl/?url=${encodeURIComponent(inner)}&w=1200&h=630&fit=cover&output=jpg&q=80`
  }
  return `https://images.weserv.nl/?url=${encodeURIComponent(url.host + url.pathname + url.search)}&w=1200&h=630&fit=cover&output=jpg&q=80`
}

/** "1 hr 5 min" → "PT1H5M" */
export function isoDuration(text?: string): string | undefined {
  const s = String(text || '')
  const h = Number(/(\d+)\s*h/i.exec(s)?.[1] || 0)
  const m = Number(/(\d+)\s*m/i.exec(s)?.[1] || 0)
  return h || m ? `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}` : undefined
}

const publisher = { '@type': 'Organization', name: PUBLISHER, url: 'https://www.biohackers.world' }

const crumbs = (...items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Biohacking Hub', '/'] as [string, string], ...items].map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(path),
  })),
})

const collection = (name: string, description: string, path: string) => ({
  '@context': 'https://schema.org', '@type': 'CollectionPage', name, description, url: absoluteUrl(path),
  isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/') },
})

const ENTITY_TYPE: Record<string, string> = { molecule: 'Supplement', compound: 'Compound', biomarker: 'Biomarker', protocol: 'Protocol', concept: 'Concept', device: 'Device', diagnostic: 'Diagnostic', environmental: 'Environmental factor' }

// A published edit's writer wins over the built-in writer list, as on the article page.
const articleAuthor = (slug: string): string | undefined =>
  A[slug]?.['detail']?.author?.name || (articleAuthors as Record<string, { name?: string }>)[slug]?.name

const page = (p: Partial<PageSeo> & { title: string; path: string }): PageSeo => ({
  description: DEFAULT_DESCRIPTION, type: 'website', jsonLd: [], ...p,
  ...(p.description ? { description: seoDescription(p.description) } : {}),
})

const missing = (path: string): PageSeo =>
  page({ title: seoTitle('Page not found'), path, description: "That page isn't in the Biohacking Hub.", noindex: true })

function articleSeo(a: Any): PageSeo {
  const path = `/articles/${a['slug']}`
  const description = seoDescription(a['excerpt'] || a['detail']?.intro || a['title'])
  const image = shareImage(a['image'])
  const author = articleAuthor(a['slug'])
  return page({
    title: seoTitle(a['title']), description, path, type: 'article', image, imageAlt: a['title'],
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: clean(a['title']).slice(0, 110), description,
      ...(image ? { image: [image] } : {}),
      ...(a['date'] ? { datePublished: a['date'] } : {}),
      author: author ? { '@type': 'Person', name: author } : publisher,
      publisher,
      mainEntityOfPage: absoluteUrl(path),
      ...(a['topics']?.some((t: string) => T[t]) ? { articleSection: a['topics'].filter((t: string) => T[t]).map((t: string) => T[t]?.['name']) } : {}),
    }, crumbs(['Blog', '/blog'], [clean(a['title']), path])],
  })
}

function episodeSeo(p: Any): PageSeo {
  const path = `/podcast/${p['slug']}`
  const guests = clean(p['guest'])
  const description = seoDescription(p['description'] || `${PODCAST_NAME} podcast episode${guests ? ` with ${guests}` : ''}.`)
  const image = shareImage(p['image'])
  const duration = isoDuration(p['duration'])
  return page({
    title: seoTitle(p['title']), description, path, type: 'article', image, imageAlt: p['title'],
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'PodcastEpisode',
      name: clean(p['title']), description, url: absoluteUrl(path),
      ...(image ? { image } : {}),
      ...(p['date'] ? { datePublished: p['date'] } : {}),
      ...(duration ? { timeRequired: duration } : {}),
      ...(p['number'] ? { episodeNumber: Number(p['number']) || p['number'] } : {}),
      ...(p['audio'] ? { associatedMedia: { '@type': 'MediaObject', contentUrl: p['audio'] } } : {}),
      partOfSeries: { '@type': 'PodcastSeries', name: PODCAST_NAME, url: absoluteUrl('/podcast') },
    }, crumbs(['Podcast', '/podcast'], [clean(p['title']), path])],
  })
}

function profileSeo(b: Any): PageSeo {
  const path = `/biohackers/${b['slug']}`
  const description = seoDescription(b['summary'] || b['known'] || b['title'] || `${b['name']} on the Biohacking Hub.`)
  const image = shareImage(b['image'])
  const sameAs = [...Object.values(b['social'] || {}), b['website']].filter((u): u is string => typeof u === 'string' && /^https?:/.test(u))
  return page({
    title: seoTitle(`${b['name']} — Biohacker Profile`), description, path, type: 'profile', image, imageAlt: b['name'],
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'ProfilePage', url: absoluteUrl(path),
      mainEntity: {
        '@type': 'Person', name: clean(b['name']), description,
        ...(b['title'] ? { jobTitle: seoDescription(b['title'], 120) } : {}),
        ...(image ? { image } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
    }, crumbs(['Top Biohackers', '/biohackers'], [clean(b['name']), path])],
  })
}

function entitySeo(e: Any): PageSeo {
  const path = `/knowledge/${e['slug']}`
  const kind = ENTITY_TYPE[e['type']] || 'Guide'
  const description = seoDescription(e['summary'] || `${e['name']}: what it is and how it works.`)
  return page({
    title: seoTitle(`${e['name']}: ${kind} Guide`), description, path, type: 'article',
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'Article',
      headline: clean(e['name']), description, publisher, author: publisher,
      mainEntityOfPage: absoluteUrl(path),
      ...(e['updated'] ? { dateModified: e['updated'] } : {}),
      about: { '@type': 'DefinedTerm', name: clean(e['name']), ...(e['aka']?.length ? { alternateName: e['aka'] } : {}) },
    }, crumbs(['Insights', '/knowledge-base'], [clean(e['name']), path])],
  })
}

const STATIC: Record<string, { title: string; description: string; section?: string; noindex?: boolean }> = {
  '/blog': { title: 'Biohacking Blog: Articles & Research', description: 'Biohacking articles on sleep, longevity, cognition, nutrition, skincare and metabolic health, written and reviewed by the Biohackers World team.', section: 'Blog' },
  '/knowledge-base': { title: 'Insights: Guides & FAQ', description: 'Plain-language guides to supplements, compounds, biomarkers and protocols, plus how-to guides and answers to common biohacking questions.', section: 'Insights' },
  '/biohackers': { title: 'Top Biohackers: Experts & Speakers', description: 'Profiles of leading biohackers, longevity researchers and Biohackers World speakers, with their focus areas, backgrounds and links.', section: 'Top Biohackers' },
  '/social': { title: 'Follow Biohackers World', description: 'Find Biohackers World on Instagram, YouTube, podcasts and other social platforms for daily biohacking tips and conference updates.', section: 'Social' },
  '/reports': { title: 'Biohacking Reports & Industry Statistics', description: 'Industry statistics, original surveys and conference reports from Biohackers World.', section: 'Reports' },
  '/about': { title: 'How the Biohacking Hub Works', description: 'The Biohacking Hub is organised around interests and goals, topics, and individual knowledge entries, so you can start from what you want to fix.', section: 'How the Hub works' },
  '/search': { title: 'Search', description: 'Search across supplements, compounds, biomarkers, protocols, articles, episodes and how-to guides.', noindex: true },
}

/** Head data for a visited address (router path without the mount prefix). */
export function pageSeo(pathname: string, search = ''): PageSeo {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/') return page({
    title: DEFAULT_TITLE, path, description: DEFAULT_DESCRIPTION,
  })
  if (path === '/podcast') {
    const description = seoDescription(`${PODCAST_NAME} is the Biohackers World podcast: conversations with doctors, researchers and founders on longevity, performance and health optimization.`)
    return page({
      title: seoTitle(`${PODCAST_NAME} Podcast: All Episodes`), description, path,
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'PodcastSeries', name: PODCAST_NAME, description, url: absoluteUrl(path), publisher }, crumbs(['Podcast', path])],
    })
  }
  const fixed = STATIC[path]
  if (fixed) return page({
    title: seoTitle(fixed.title), description: fixed.description, path, noindex: fixed.noindex,
    jsonLd: fixed.section ? [collection(fixed.title, fixed.description, path), crumbs([fixed.section, path])] : [],
  })
  const [, section, slug, extra] = path.split('/')
  if (!slug || extra) return missing(path)
  if (section === 'articles') {
    // Unsaved editor previews set their own private head.
    if (new URLSearchParams(search).has('preview')) return page({ title: 'Preview', path, noindex: true })
    return A[slug] ? articleSeo(A[slug]) : missing(path)
  }
  if (section === 'podcast') return EP[slug] ? episodeSeo(EP[slug]) : missing(path)
  if (section === 'biohackers') return H[slug] ? profileSeo(H[slug]) : missing(path)
  if (section === 'knowledge') return E[slug] ? entitySeo(E[slug]) : missing(path)
  if (section === 'topics') {
    const t = T[slug]
    if (!t) return missing(path)
    const title = `${t['name']} Biohacking: Guides, Research & Podcasts`
    const description = seoDescription(t['summary'] || t['tagline'])
    return page({ title: seoTitle(title), description, path, jsonLd: [collection(title, description, path), crumbs(['Insights', '/knowledge-base'], [clean(t['name']), path])] })
  }
  if (section === 'interests') {
    const pr = PR[slug]
    if (!pr) return missing(path)
    const title = `${pr['name']}: Causes, Signs & What Helps`
    const description = seoDescription(pr['summary'] || pr['tagline'])
    return page({ title: seoTitle(title), description, path, jsonLd: [collection(title, description, path), crumbs([clean(pr['name']), path])] })
  }
  return missing(path)
}

export type SitemapEntry = { path: string; lastmod?: string }
const day = (s?: string) => (/^\d{4}-\d{2}-\d{2}/.test(String(s || '')) ? String(s).slice(0, 10) : undefined)

/** Every indexable page; dates only where the content records its own. */
export function sitemapEntries(): SitemapEntry[] {
  return [
    ...['/', '/blog', '/podcast', '/knowledge-base', '/biohackers', '/social', '/reports', '/about'].map((path) => ({ path })),
    ...topics.map((t) => ({ path: `/topics/${t['slug']}` })),
    ...problems.map((p) => ({ path: `/interests/${p['slug']}` })),
    ...articles.map((a) => ({ path: `/articles/${a['slug']}`, lastmod: day(a['date']) })),
    ...episodes.map((p) => ({ path: `/podcast/${p['slug']}`, lastmod: day(p['date']) })),
    ...entities.map((e) => ({ path: `/knowledge/${e['slug']}`, lastmod: day(e['updated']) })),
    ...hackers.map((b) => ({ path: `/biohackers/${b['slug']}` })),
  ]
}

/** The sitemap lists each page at its public, canonical address (www.biohackers.world/hub/...),
 *  the same address as the page's canonical link, so search engines accept the entries. */
export const sitemapUrl = (path: string) => absoluteUrl(path)

export function sitemapXml(entries: SitemapEntry[]): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const rows = entries.map(({ path, lastmod }) => `  <url><loc>${esc(sitemapUrl(path))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`
}
