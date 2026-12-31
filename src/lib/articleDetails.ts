// Full built-in article bodies keyed by slug (block lists from biohackers.world).
// Each body is its own file loaded on demand, so opening one article never
// downloads every other article's text. Admin, which lists them all, uses
// `admin/articleDetailsAll.ts`.
const DETAILS = import.meta.glob('../data/article-details/*.json', { import: 'default' }) as Record<string, () => Promise<any>>

/** The built-in body for `slug`, or null when the article has none. */
export const loadBuiltInDetail = async (slug: string): Promise<any> =>
  (await DETAILS[`../data/article-details/${slug}.json`]?.()) ?? null
