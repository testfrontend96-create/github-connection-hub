// Every built-in article body at once, for Admin's article list and editor.
// Read as text (`?raw`) so these copies stay inside Admin's own code file; a plain
// import would share the public article page's on-demand files and Admin would
// request each one separately.
const RAW = import.meta.glob('../data/article-details/*.json', { eager: true, import: 'default', query: '?raw' }) as Record<string, string>
const parsed = new Map<string, any>()

export const builtInDetail = (slug: string): any => {
  if (!parsed.has(slug)) {
    const text = RAW[`../data/article-details/${slug}.json`]
    parsed.set(slug, text ? JSON.parse(text) : undefined)
  }
  return parsed.get(slug)
}
