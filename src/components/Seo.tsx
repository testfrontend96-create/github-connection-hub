import { useEffect } from 'react'
import { useLocation } from '@/lib/hubRouter'
import { SITE_NAME, absoluteUrl, pageSeo, robotsFor, type PageSeo } from '../lib/seo'

function setMeta(attr: 'name' | 'property', key: string, content?: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!content) { if (tag?.dataset['seo']) tag.remove(); return }
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    tag.dataset['seo'] = '1'
    document.head.appendChild(tag)
  }
  if (tag.content !== content) tag.content = content
}

export function applySeo(seo: PageSeo) {
  const url = absoluteUrl(seo.path)
  document.title = seo.title
  setMeta('name', 'description', seo.description)
  const robots = robotsFor(seo.noindex)
  setMeta('name', 'robots', robots)
  setMeta('property', 'og:site_name', SITE_NAME)
  setMeta('property', 'og:title', seo.title)
  setMeta('property', 'og:description', seo.description)
  setMeta('property', 'og:type', seo.type)
  setMeta('property', 'og:url', url)
  setMeta('property', 'og:image', seo.image)
  setMeta('property', 'og:image:width', seo.image ? '1200' : undefined)
  setMeta('property', 'og:image:height', seo.image ? '630' : undefined)
  setMeta('property', 'og:image:alt', seo.image ? seo.imageAlt : undefined)
  setMeta('name', 'twitter:card', 'summary_large_image')
  setMeta('name', 'twitter:title', seo.title)
  setMeta('name', 'twitter:description', seo.description)
  setMeta('name', 'twitter:image', seo.image)

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (robots) canonical?.remove()
  else {
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = url
  }

  let script = document.head.querySelector<HTMLScriptElement>('script#page-jsonld')
  if (!seo.jsonLd.length) script?.remove()
  else {
    if (!script) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.id = 'page-jsonld'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(seo.jsonLd.length === 1 ? seo.jsonLd[0] : seo.jsonLd).replace(/</g, '\\u003c')
  }
}

/** Keeps the document head in step with the visited page. */
export default function Seo() {
  const { pathname, search } = useLocation()
  // Unsaved article previews manage their own private title and robots tag.
  const preview = pathname.startsWith('/articles/') && new URLSearchParams(search).has('preview')
  useEffect(() => {
    if (!preview) applySeo(pageSeo(pathname, search))
  }, [pathname, search, preview])
  return null
}
