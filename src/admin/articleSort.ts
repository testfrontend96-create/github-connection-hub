export type ArticleSort = 'author' | 'publishDate' | 'title' | 'topic' | 'updatedDate'
export type ArticleSortValues = { author?: string; publishDate?: string; title?: string; topic?: string; updatedDate?: string; slug: string }

export function sortAdminArticles<T>(items: T[], sort: ArticleSort, values: (item: T) => ArticleSortValues): T[] {
  return [...items].sort((a, b) => {
    const av = values(a), bv = values(b)
    const left = av[sort] || '', right = bv[sort] || ''
    if (!left && right) return 1
    if (left && !right) return -1
    const order = left.localeCompare(right, 'en', { sensitivity: 'base', numeric: true })
    return (sort === 'publishDate' || sort === 'updatedDate' ? -order : order)
      || (av.title || '').localeCompare(bv.title || '', 'en', { sensitivity: 'base' })
      || av.slug.localeCompare(bv.slug)
  })
}