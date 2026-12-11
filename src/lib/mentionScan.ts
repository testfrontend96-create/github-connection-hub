// In-browser scan that proposes Knowledge Base mentions from an article's own text: entries it names, and entries its subject matter points to.
import { CONCEPTS } from './mentionConcepts'
export type ScanEntry = { slug: string; name?: string; aka?: string[]; summary?: string }
type Block = { t?: string; text?: string; items?: string[]; rows?: string[][] }
export type ScanArticle = { title?: string; excerpt?: string; body?: string[]; detail?: { intro?: string; highlights?: string[]; blocks?: Block[] } }

export const MIN_SCAN_WORDS = 250
export const MAX_SCAN_MENTIONS = 8
const DRIFT_SHARE = 0.2
const DRIFT_WORDS = 100

// Extra spellings readers use, and names too generic to match on their own.
const EXTRA: Record<string, string[]> = {
  'omega-3': ['omega 3s', 'fish oil'], 'vitamin-d': ['vitamin d3'], 'meditation': ['meditate', 'meditating'],
  'insulin-resistance': ['insulin sensitivity'], 'sleep-hygiene-protocol': ['sleep hygiene', 'sleep routine'],
  'ldl-cholesterol': ['ldl c', 'ldl'], 'lipoprotein-a': ['lp a'], 'coq10': ['coenzyme q10', 'ubiquinol'],
  'smart-ring': ['oura'], 'dexa-scan': ['dexa', 'dxa'], 'air-purifier': ['hepa'], 'vitamin-b12': ['b12'],
  'ketogenic-diet': ['ketogenic', 'keto'], 'hrv': ['heart rate variability'], 'nad': ['nad'],
  'cold-exposure': ['cold plunge', 'ice bath', 'cold therapy'], 'sauna-heat-therapy': ['sauna'],
  'continuous-glucose-monitoring': ['cgm', 'continuous glucose monitor'], 'zone-2-training': ['zone 2'],
  'hormone-replacement-therapy': ['hrt', 'hormone therapy', 'trt'], 'thyroid-panel': ['thyroid', 'tsh'],
}
const SKIP = new Set(['sleep', 'protein', 'fasting', 'diet', 'light', 'heat', 'cold', 'iron', 'air', 'test', 'ring', 'scan', 'if', 'mb', 'insulin'])

const normalize = (text: string) => (text || '').toLowerCase().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim()

function parts(article: ScanArticle) {
  const blocks = article.detail?.blocks || []
  const heading = (block: Block) => /^h[234]$/.test(block.t || '')
  const headings = blocks.filter(heading).map(block => block.text || '').join(' ')
  const written = blocks.filter(block => ['p', 'ul', 'ol', 'note', 'table'].includes(block.t || ''))
    .flatMap(block => [block.text || '', ...(block.items || []), ...(block.rows || []).flat()]).join(' ')
  return {
    title: normalize(article.title || ''),
    headings: normalize(headings),
    lead: normalize([article.excerpt, article.detail?.intro, ...(article.detail?.highlights || [])].join(' ')),
    body: normalize(written || (article.body || []).join(' ')),
  }
}

/** Words an editor has written in the body, opening paragraph and highlights. */
export function articleWordCount(article: ScanArticle): number {
  const text = parts(article)
  return [text.headings, normalize([article.detail?.intro, ...(article.detail?.highlights || [])].join(' ')), text.body].join(' ').split(' ').filter(Boolean).length
}

/** Plain text of the article, for the AI scan. */
export function articlePlainText(article: ScanArticle): string {
  const blocks = (article.detail?.blocks || []).filter(block => ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'note', 'table'].includes(block.t || ''))
  const lines = [article.excerpt, article.detail?.intro, ...(article.detail?.highlights || []),
    ...blocks.flatMap(block => [block.text || '', ...(block.items || []), ...(block.rows || []).map(row => row.join(' | '))]),
    ...(blocks.length ? [] : article.body || [])]
  return lines.map(line => (line || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()).filter(Boolean).join('\n')
}

/** A scan is due once the article is long enough and has never been scanned, or its length moved a lot since. */
export function scanDue(words: number, scannedAt: number | null): boolean {
  if (words < MIN_SCAN_WORDS) return false
  if (scannedAt == null) return true
  return Math.abs(words - scannedAt) >= Math.max(DRIFT_WORDS, scannedAt * DRIFT_SHARE)
}

const pad = (value: string) => ` ${value} `
const pattern = (term: string) => new RegExp(`(?<= )${term.length > 4 && term.endsWith('s') ? term.slice(0, -1) : term}s?(?= )`, 'g')

/** Entries the article names or is clearly about, most relevant first. */
export function scanMentions(article: ScanArticle, entries: ScanEntry[]): string[] {
  const text = parts(article)
  const padded = { title: pad(text.title), headings: pad(text.headings), lead: pad(text.lead), body: pad(text.body) }
  const everything = pad([text.title, text.headings, text.lead, text.body].join(' '))
  const top = pad([text.title, text.headings].join(' '))
  return entries.map((entry, index) => {
    const terms = [...new Set([entry.name || '', entry.slug.replace(/-/g, ' '), ...(entry.aka || []), ...(EXTRA[entry.slug] || [])].map(normalize))]
      .filter(term => term.length >= 3 && !SKIP.has(term))
    const patterns = terms.map(pattern)
    const matches = (value: string) => Math.max(0, ...patterns.map(item => (value.match(item) || []).length))
    const title = matches(padded.title), headings = matches(padded.headings), running = matches(padded.lead) + matches(padded.body)
    // Meaning: several different related ideas must appear, so one stray phrase never tags an article.
    const ideas = [...new Set((CONCEPTS[entry.slug] || []).map(normalize))].filter(idea => idea.length >= 3 && !terms.includes(idea))
    const hits = ideas.map(idea => ({ all: (everything.match(pattern(idea)) || []).length, top: (top.match(pattern(idea)) || []).length })).filter(hit => hit.all > 0)
    const distinct = hits.length, total = hits.reduce((sum, hit) => sum + hit.all, 0), leading = hits.reduce((sum, hit) => sum + hit.top, 0)
    const named = title > 0 || headings > 0 || running >= 3
    const about = (distinct >= 3 && total >= 6) || (distinct >= 2 && leading >= 1 && total >= 4) || (running >= 1 && distinct >= 2 && total >= 4)
    const score = title * 100 + headings * 25 + matches(padded.lead) * 10 + matches(padded.body) + leading * 12 + distinct * 3 + total
    return { slug: entry.slug, index, score, keep: named || about }
  }).filter(item => item.keep).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, MAX_SCAN_MENTIONS).map(item => item.slug)
}

/** Adds what a scan found without removing an editor's picks or re-adding what they took off. */
export function mergeMentions(current: string[], found: string[], dismissed: string[] = []): { next: string[]; added: string[] } {
  const added = [...new Set(found)].filter(slug => !current.includes(slug) && !dismissed.includes(slug))
  return { next: [...current, ...added], added }
}

/** What an entry covers, in a sentence, so the AI scan can judge by meaning rather than by name. */
export function entryAbout(entry: ScanEntry): string {
  const summary = (entry.summary || '').replace(/\s+/g, ' ').trim()
  const sentence = summary.split(/(?<=[.!?])\s/)[0] || ''
  const also = (entry.aka || []).slice(0, 4).join(', ')
  return [also && `Also called ${also}.`, sentence].filter(Boolean).join(' ').slice(0, 400)
}
