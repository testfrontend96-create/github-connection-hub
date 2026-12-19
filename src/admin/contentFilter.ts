export type ContentFilter = 'all' | 'active' | 'hidden'
export const DEFAULT_CONTENT_FILTER: ContentFilter = 'active'

export function matchesContentFilter(visible: boolean, filter: ContentFilter): boolean {
  return filter === 'all' || (filter === 'active' ? visible : !visible)
}

export function contentFilterCounts(items: { _visible: boolean }[]): Record<ContentFilter, number> {
  const active = items.filter(item => item._visible).length
  return { active, hidden: items.length - active, all: items.length }
}