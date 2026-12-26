// Turns the page's search and sharing data (seo.ts) into head tags the server
// writes into each page, so crawlers read them without running any script.
import { SITE_NAME, absoluteUrl, pageSeo, robotsFor, type PageSeo } from './seo'
import { faviconFor } from './favicon'
import { hubPath } from './hubAddress'

type Meta = { title: string } | { name: string; content: string } | { property: string; content: string }

const searchString = (search: unknown): string => {
  if (!search || typeof search !== 'object') return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search as Record<string, unknown>)) params.set(key, typeof value === 'string' ? value : JSON.stringify(value))
  return params.toString()
}

export function headFor(seo: PageSeo, pathname: string) {
  const url = absoluteUrl(seo.path)
  const robots = robotsFor(seo.noindex)
  const meta: Meta[] = [
    { title: seo.title },
    { name: 'description', content: seo.description },
    ...(robots ? [{ name: 'robots', content: robots }] : []),
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:title', content: seo.title },
    { property: 'og:description', content: seo.description },
    { property: 'og:type', content: seo.type },
    { property: 'og:url', content: url },
    ...(seo.image ? [
      { property: 'og:image', content: seo.image },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      ...(seo.imageAlt ? [{ property: 'og:image:alt', content: seo.imageAlt }] : []),
      { name: 'twitter:image', content: seo.image },
    ] : []),
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: seo.title },
    { name: 'twitter:description', content: seo.description },
  ]
  return {
    meta,
    links: [
      // A page kept out of search carries no canonical address.
      ...(robots ? [] : [{ rel: 'canonical', href: url }]),
      { rel: 'icon', type: 'image/webp', href: hubPath(faviconFor(pathname)) },
    ],
    scripts: seo.jsonLd.length ? [{
      type: 'application/ld+json',
      children: JSON.stringify(seo.jsonLd.length === 1 ? seo.jsonLd[0] : seo.jsonLd).replace(/</g, '\\u003c'),
    }] : [],
  }
}

/** Head tags for a public page, from the visited path (without the mount) and its query. */
export const pageHead = (match: { pathname: string; search?: unknown }) => {
  const pathname = match.pathname.replace(/\/+$/, '') || '/'
  return headFor(pageSeo(pathname, searchString(match.search)), pathname)
}
