import { BLOG_INITIAL_ARTICLE_COUNT } from './browsing'

export type BlogVisit = { query: string; category: string; shown: number; scrollY: number }
type VisitStorage = Pick<Storage, 'getItem' | 'setItem'>
const storageKey = (key: string) => `hub:blog-visit:${key}`

export function readBlogVisit(storage: VisitStorage, key: string): BlogVisit | undefined {
  try {
    const raw = storage.getItem(storageKey(key))
    if (!raw) return
    const visit = JSON.parse(raw)
    if (typeof visit.query !== 'string' || typeof visit.category !== 'string' ||
      !Number.isInteger(visit.shown) || visit.shown < BLOG_INITIAL_ARTICLE_COUNT ||
      !Number.isFinite(visit.scrollY) || visit.scrollY < 0) return
    return visit
  } catch { return }
}

export function saveBlogVisit(storage: VisitStorage, key: string, visit: BlogVisit) {
  try { storage.setItem(storageKey(key), JSON.stringify(visit)) } catch { /* Storage may be disabled. */ }
}