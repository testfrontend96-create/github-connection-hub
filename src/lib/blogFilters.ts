export type BlogFilters = { query: string; topic: string }

// Search and topic chips are alternative views, not intersecting filters.
export function changeBlogQuery(filters: BlogFilters, query: string): BlogFilters {
  return { query, topic: query.trim() ? 'all' : filters.topic }
}

export function changeBlogTopic(topic: string): BlogFilters {
  return { query: '', topic }
}