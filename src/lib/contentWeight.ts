// Keeps the content every page starts with small. The root loader sends a light
// copy (`slimContent`): long text only a detail page shows is left out and that
// page's own loader fetches it (`contentDetail`). Pure, so the server, the
// browser and the tests agree on exactly what is left out.
import { upgradeEntry } from './entryBody'

type Row = { kind: string; slug: string; data: Record<string, any> }
type Weighted = { rows: Row[]; feedEpisodes: Record<string, any>[]; slim?: boolean }

/** Lists show at most 400 characters of an episode description; the rest waits for the episode page. */
export const EPISODE_PREVIEW_CHARS = 640
const ENTRY_BODY = ['blocks', 'sections', 'keyFacts'] as const

export type DetailKind = 'episode' | 'article' | 'entity'
export type ContentDetail = Record<string, any> | null

const firstPicture = (blocks: any[] | undefined) => (blocks || []).find((b) => b?.['t'] === 'img' && b['src'])

function slimRow<R extends Row>(row: R): R {
  if (row.kind === 'article' && row.data?.['detail']) {
    const { author, intro, blocks } = row.data['detail']
    const picture = firstPicture(blocks)
    // Cards still need the byline, the search description and the cover fallback.
    return { ...row, data: { ...row.data, detail: { author, intro, blocks: picture ? [picture] : [] } } }
  }
  if (row.kind === 'entity' && row.data && ENTRY_BODY.some((k) => k in row.data)) {
    const data = { ...row.data }
    for (const k of ENTRY_BODY) delete data[k]
    return { ...row, data }
  }
  return row
}

// Never cut an emoji in half: half a character does not survive being sent to the
// browser, and the page would then look changed and redraw on its first refresh.
const preview = (text: string) => {
  const high = text.charCodeAt(EPISODE_PREVIEW_CHARS - 1)
  return text.slice(0, high >= 0xd800 && high <= 0xdbff ? EPISODE_PREVIEW_CHARS - 1 : EPISODE_PREVIEW_CHARS)
}

/** The light copy. Idempotent: slimming a light copy returns the same content. */
export function slimContent<T extends Weighted>(content: T): T {
  return {
    ...content,
    rows: content.rows.map(slimRow),
    feedEpisodes: content.feedEpisodes.map((e) =>
      typeof e['description'] === 'string' && e['description'].length > EPISODE_PREVIEW_CHARS
        ? { ...e, description: preview(e['description']) }
        : e),
    slim: true,
  }
}

/**
 * What `slimContent` left out for one item, read from the full content.
 * Episodes are keyed by their feed id (`guid`), articles and entries by slug.
 */
export function contentDetail(full: Weighted, kind: DetailKind, key: string): ContentDetail {
  if (kind === 'episode') {
    const description = full.feedEpisodes.find((e) => e['guid'] === key)?.['description']
    return typeof description === 'string' ? { description } : null
  }
  const row = full.rows.find((r) => r.kind === kind && r.slug === key)
  if (!row?.data) return null
  if (kind === 'article') return row.data['detail'] ? { detail: row.data['detail'] } : null
  const data = upgradeEntry(row.data)
  const out: Record<string, any> = {}
  for (const k of ['blocks', 'keyFacts']) if (k in data) out[k] = data[k]
  return Object.keys(out).length ? out : null
}

/** An episode's full description replaces its preview; a description edited in Admin is kept. */
export const fullDescription = (shown: unknown, detail: ContentDetail): string => {
  const text = String(shown ?? '')
  const full = detail?.['description']
  return typeof full === 'string' && full.startsWith(text) ? full : text
}
