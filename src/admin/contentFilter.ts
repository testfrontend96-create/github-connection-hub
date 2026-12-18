export type ContentFilter = 'all' | 'active' | 'hidden'
export const DEFAULT_CONTENT_FILTER: ContentFilter = 'active'

export function matchesContentFilter(visible: boolean, filter: ContentFilter): boolean {
  return filter === 'all' || (filter === 'active' ? visible : !visible)
}