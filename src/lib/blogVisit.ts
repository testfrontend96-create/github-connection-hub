import { BLOG_INITIAL_ARTICLE_COUNT } from './browsing'

export type BlogVisit = { query: string; topic: string; shown: number }
type VisitStorage = Pick<Storage, 'getItem' | 'setItem'>
const storageKey = (key: string) => `hub:blog-visit:${key}`

export function readBlogVisit(storage: VisitStorage, key: string): BlogVisit | undefined {
  try {
    const raw = storage.getItem(storageKey(key))
    if (!raw) return
    const { query, topic, shown } = JSON.parse(raw) as Partial<BlogVisit>
    if (typeof query !== 'string' || typeof topic !== 'string' ||
      typeof shown !== 'number' || !Number.isInteger(shown) || shown < BLOG_INITIAL_ARTICLE_COUNT) return
    return { query, topic, shown }
  } catch { return }
}

export function saveBlogVisit(storage: VisitStorage, key: string, visit: BlogVisit) {
  try { storage.setItem(storageKey(key), JSON.stringify(visit)) } catch { /* Storage may be disabled. */ }
}