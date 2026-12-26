import snapshot from '../data/topic-page-views.json'
import { HUB_MOUNTS } from './hubAddress'
import { isLikelyBot } from './viewTarget'

type Topic = { slug: string }
type Article = { slug: string; topics?: string[] }
type PageViews = { path: string; views: number }
let currentPages: PageViews[] = snapshot.pages
export function setTopicPageViews(pages: PageViews[]) { currentPages = pages }

export function shouldCountHubView(host: string, path: string, userAgent: string, webdriver?: boolean) {
  return ['www.biohackers.world', 'biohackers.world', 'biohacking-hub.lovable.app', 'hub.biohackers.world'].includes(host.toLowerCase())
    && /^\/(topics|articles)\/[a-z0-9-]{1,200}$/.test(popularityPath(path))
    && !isLikelyBot(userAgent, webdriver)
}

/** Root-hosted and proxied addresses refer to the same Hub page. */
export function popularityPath(path: string): string {
  const clean = path.split(/[?#]/, 1)[0]?.replace(/\/+$/, '') || '/'
  const mount = HUB_MOUNTS.find(m => clean === m || clean.startsWith(`${m}/`))
  return mount ? clean.slice(mount.length) || '/' : clean
}

export function topicViewTotals(topics: Topic[], articles: Article[], pages: PageViews[]) {
  const views = new Map<string, number>()
  for (const page of pages) {
    const path = popularityPath(page.path)
    views.set(path, (views.get(path) || 0) + page.views)
  }
  return Object.fromEntries(topics.map(topic => [topic.slug,
    (views.get(`/topics/${topic.slug}`) || 0) + articles
      .filter(article => article.topics?.includes(topic.slug))
      .reduce((sum, article) => sum + (views.get(`/articles/${article.slug}`) || 0), 0),
  ])) as Record<string, number>
}

/** Keep the input order for equal totals, including topics with no views yet. */
export function rankTopics<T extends Topic>(topics: T[], articles: Article[], pages: PageViews[] = currentPages): T[] {
  const totals = topicViewTotals(topics, articles, pages)
  return [...topics].sort((a, b) => (totals[b.slug] ?? 0) - (totals[a.slug] ?? 0))
}