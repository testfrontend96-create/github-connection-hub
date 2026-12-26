import { hasUsageStats } from './usageStats'

export type ArticleSort = 'author' | 'publishDate' | 'title' | 'topic' | 'updatedDate' | 'views' | 'guest' | 'category'
export type ArticleSortValues = { author?: string | undefined; publishDate?: string | undefined; title?: string | undefined; topic?: string | undefined; updatedDate?: string | undefined; views?: number | undefined; guest?: string | undefined; category?: string | undefined; slug: string }

export function adminSortOptions(kind: string, showViews: boolean): [ArticleSort, string][] {
  const options: [ArticleSort, string][] = []
  if (kind === 'article') options.push(['author', 'Author (A–Z)'])
  if (['article', 'episode', 'howto', 'report'].includes(kind)) options.push(['publishDate', 'Publish date (newest first)'])
  options.push(['title', `${['entity', 'biohacker', 'topic', 'problem'].includes(kind) ? 'Name' : kind === 'faq' ? 'Question' : kind === 'social' ? 'Platform' : 'Title'} (A–Z)`])
  if (['article', 'episode', 'entity', 'howto', 'biohacker', 'problem', 'report'].includes(kind)) options.push(['topic', 'Topic (A–Z)'])
  if (kind === 'episode') options.push(['guest', 'Guest (A–Z)'])
  if (kind === 'entity') options.push(['category', 'Type (A–Z)'])
  if (kind === 'report') options.push(['category', 'Format (A–Z)'])
  if (kind === 'biohacker') options.push(['category', 'Role (A–Z)'])
  options.push(['updatedDate', 'Updated date (newest first)'])
  if (showViews && hasUsageStats(kind)) options.push(['views', 'Views (highest first)'])
  return options
}

export function sortAdminArticles<T>(items: T[], sort: ArticleSort, values: (item: T) => ArticleSortValues): T[] {
  return [...items].sort((a, b) => {
    const av = values(a), bv = values(b)
    if (sort === 'views') return ((bv.views || 0) - (av.views || 0))
      || (av.title || '').localeCompare(bv.title || '', 'en', { sensitivity: 'base' })
      || av.slug.localeCompare(bv.slug)
    const left = av[sort] || '', right = bv[sort] || ''
    if (!left && right) return 1
    if (left && !right) return -1
    const order = left.localeCompare(right, 'en', { sensitivity: 'base', numeric: true })
    return (sort === 'publishDate' || sort === 'updatedDate' ? -order : order)
      || (av.title || '').localeCompare(bv.title || '', 'en', { sensitivity: 'base' })
      || av.slug.localeCompare(bv.slug)
  })
}