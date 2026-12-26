type Entry = { name?: string }
type Block = { t?: string; text?: string; items?: string[]; rows?: string[][] }
type Detail = { intro?: string; highlights?: string[]; blocks?: Block[] }
type Article = { title?: string; excerpt?: string; body?: string[]; entities?: string[] }

const normalize = (text: string) => text.toLowerCase().replace(/\[[^\]]+\]\([^)]+\)/g, match => match.slice(1, match.indexOf(']'))).replace(/[^a-z0-9]+/g, ' ').trim()
const aliases: Record<string, string[]> = {
  'sleep-protocol': ['sleep'], 'sleep-hygiene-protocol': ['sleep', 'sleep hygiene'], 'omega-3': ['omega 3', 'omega 3s'],
  'vitamin-d': ['vitamin d', 'vitamin d3'], 'meditation': ['meditation', 'meditate'],
  'creatine': ['creatine'], 'insulin-resistance': ['insulin resistance', 'insulin sensitivity'],
}
const count = (text: string, term: string) => (` ${normalize(text)} `).split(` ${normalize(term)} `).length - 1

export function rankArticleTags(article: Article, detail: Detail | undefined, entries: Record<string, Entry>): string[] {
  const blocks = (detail?.blocks || []).filter(block => ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'note', 'table'].includes(block.t || ''))
  const headings = blocks.filter(block => /^h[234]$/.test(block.t || '')).map(block => block.text || '').join(' ')
  const body = blocks.filter(block => !/^h[234]$/.test(block.t || '')).flatMap(block => [block.text || '', ...(block.items || []), ...(block.rows || []).flat()]).join(' ') || (article.body || []).join(' ')
  return [...new Set(article.entities || [])].filter(slug => entries[slug]).map((slug, index) => {
    const terms = [...new Set([entries[slug]?.name || slug, slug.replace(/-/g, ' '), ...(aliases[slug] || [])].map(normalize))]
    const matches = (text: string) => Math.max(...terms.map(term => count(text, term)))
    const score = matches(article.title || '') * 100 + matches(headings) * 25 + matches([article.excerpt, detail?.intro, ...(detail?.highlights || [])].join(' ')) * 10 + matches(body)
    return { slug, score, index }
  }).sort((a, b) => b.score - a.score || a.index - b.index).map(item => item.slug)
}

export function fittingTagCount(widths: number[], available: number, gap: number): number {
  let used = 0, count = 0
  for (const width of widths) {
    const next = used + (count ? gap : 0) + width
    if (next > available) break
    used = next
    count++
  }
  return count
}