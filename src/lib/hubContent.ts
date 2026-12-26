// Hands the content loaded on the server to the pages, on the server and in the browser.
import { rebuildContent } from './data'
import { adoptContent, currentContent, loadServerContent, type HubContent } from './remote'

export type RootData = {
  content: HubContent
  /** Random per request; the server and the browser draw the same homepage picks from it. */
  seed: number
}

/** Root loader: on the server, a fresh-enough full load; in the browser, what is already on screen. */
export async function loadRootData(): Promise<RootData> {
  const seed = Math.floor(Math.random() * 0x7fffffff)
  if (typeof window !== 'undefined') return { content: currentContent(), seed }
  const data = { content: await loadServerContent(), seed }
  applyRootData(data)
  return data
}

/** Idempotent: call before anything reads the content lists (head data and the first draw). */
export function applyRootData(data: RootData | undefined) {
  if (data && adoptContent(data.content)) rebuildContent()
}
