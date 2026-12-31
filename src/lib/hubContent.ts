// Hands the content loaded on the server to the pages, on the server and in the browser.
import { rebuildContent } from './data'
import { adoptContent, currentContent, loadServerContent, type HubContent } from './remote'

export type RootData = {
  content: HubContent
  /** Random per request; the server and the browser draw the same homepage picks from it. */
  seed: number
}

/** Reuse only this request's beforeLoad result, never another request's copy. */
export async function loadRootData(full = false, requestContent?: HubContent): Promise<RootData> {
  const seed = Math.floor(Math.random() * 0x7fffffff)
  if (typeof window !== 'undefined') return { content: currentContent(), seed }
  // Pages start from the light copy; Admin edits whole items and gets everything.
  const data = { content: requestContent ?? await loadServerContent(undefined, full), seed }
  if (!full) applyRootData(data)
  return data
}

// Kept on the page itself in the browser, so a changed copy of this file swapped in
// by the editor preview does not adopt the page-load content again over newer content.
const openPage = typeof window === 'undefined' ? null : (window as unknown as { __hubLastApplied?: HubContent })
let lastApplied: HubContent | null = openPage?.__hubLastApplied ?? null

/** Idempotent: call before anything reads the content lists (head data and the first draw). */
export function applyRootData(data: RootData | undefined) {
  // The root loader's data never changes in the browser, yet this runs on every
  // navigation. Each copy is adopted once, so it never replaces newer content
  // (a background refresh, or the full content Admin waited for).
  if (!data || data.content === lastApplied) return
  lastApplied = data.content
  if (openPage) openPage.__hubLastApplied = data.content
  if (adoptContent(data.content)) rebuildContent()
}
