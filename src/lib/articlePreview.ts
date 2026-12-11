import { hubPath } from './hubAddress'
import { sentenceCase } from './sentenceCase'
import articlePlaceholder from '../assets/placeholder-article.webp'

const PREFIX = 'hub-article-preview:'
const MAX_AGE = 24 * 60 * 60 * 1000
type Preview = { slug: string; article: Record<string, any>; createdAt: number }

/** Use the same defaults for Apply edits and Preview, without publishing either. */
export function prepareArticle(data: Record<string, any>, slug: string) {
  const text = [data.detail?.intro || '', ...(data.detail?.blocks || []).map((b: any) => [b.text, ...(b.items || [])].filter(Boolean).join(' '))].join(' ')
  return {
    ...data, slug,
    sourceUrl: data.sources?.[0] || undefined,
    readTime: data.readTime || Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220)),
    categories: data.categories?.length ? data.categories : ['Health & Wellness'],
    excerpt: data.excerpt || data.detail?.intro?.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').slice(0, 200),
  }
}

export function readArticlePreview(storage: Pick<Storage, 'getItem'>, id: string, slug: string, now = Date.now()): Preview | null {
  try {
    const raw = storage.getItem(PREFIX + id)
    if (!raw) return null
    const value = JSON.parse(raw)
    if (value.slug !== slug || !value.article || typeof value.article.title !== 'string' ||
      typeof value.createdAt !== 'number' || now - value.createdAt > MAX_AGE || value.createdAt > now) return null
    return value
  } catch { return null }
}

export function openArticlePreview(data: Record<string, any>, slug: string): string | null {
  // Store only in the new tab: no database writes, public records or shared browser storage.
  const tab = window.open('about:blank', '_blank')
  if (!tab) return 'Please allow pop-ups for this site, then try Preview again.'
  try {
    const id = crypto.randomUUID()
    const article = {
      ...data, slug, title: sentenceCase(data.title || ''),
      image: data.image || data.detail?.blocks?.find((b: any) => b.t === 'img' && b.src)?.src || articlePlaceholder,
    }
    tab.sessionStorage.removeItem('hub-admin-return')
    tab.sessionStorage.setItem(PREFIX + id, JSON.stringify({ slug, article, createdAt: Date.now() }))
    tab.opener = null
    tab.location.replace(hubPath(`/articles/${encodeURIComponent(slug)}?preview=${id}`))
    return null
  } catch {
    tab.close()
    return 'The preview could not open. Please check browser storage is available and try again.'
  }
}