import { keyOf } from './overrides'

type Platform = { _slug?: string; slug?: string; name?: string }
type OrderRow = { slug: string; sort?: number | null }

/** Unranked platforms retain their existing order and follow ranked platforms. */
export function sortSocialPlatforms<T extends Platform>(items: T[], rows: OrderRow[]): T[] {
  const ranks = new Map(rows.map(row => [row.slug, typeof row.sort === 'number' && Number.isFinite(row.sort) ? row.sort : Infinity]))
  const rank = (item: T) => ranks.get(item._slug || item.slug || keyOf(item.name || '')) ?? Infinity
  return [...items].sort((a, b) => {
    const left = rank(a), right = rank(b)
    return left === right ? 0 : left < right ? -1 : 1
  })
}

/** Move within the full list, including platforms hidden by search or visibility. */
export function moveSocialPlatform<T extends Platform>(items: T[], slug: string, direction: -1 | 1): T[] {
  const from = items.findIndex(item => (item._slug || item.slug || keyOf(item.name || '')) === slug)
  const to = from + direction
  if (from < 0 || to < 0 || to >= items.length) return items
  const next = [...items]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}