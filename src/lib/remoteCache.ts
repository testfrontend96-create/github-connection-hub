// The last successful load of live content, kept in the browser so a returning
// visitor's page renders at once while a fresh copy is fetched in the background.
export const REMOTE_CACHE_KEY = 'hub-remote-v1'
/** A saved copy older than this is not shown; the page waits for fresh content instead. */
export const REMOTE_MAX_AGE_MS = 6 * 60 * 60 * 1000

export type RemoteSnapshot<T = any> = { at: number; content: T }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const store = (): Store | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

export function readSnapshot<T>(now = Date.now(), storage: Store | null = store()): RemoteSnapshot<T> | null {
  try {
    const saved = JSON.parse(storage?.getItem(REMOTE_CACHE_KEY) || 'null')
    if (!saved || typeof saved.at !== 'number' || !saved.content) return null
    const age = now - saved.at
    return age >= 0 && age <= REMOTE_MAX_AGE_MS ? saved : null
  } catch { return null }
}

export function writeSnapshot<T>(content: T, now = Date.now(), storage: Store | null = store()) {
  try { storage?.setItem(REMOTE_CACHE_KEY, JSON.stringify({ at: now, content })) }
  // A full or blocked store only costs the instant start on the next visit.
  catch { clearSnapshot(storage) }
}

export function clearSnapshot(storage: Store | null = store()) {
  try { storage?.removeItem(REMOTE_CACHE_KEY) } catch { /* nothing saved */ }
}

/** True when two loads would render different pages. */
export const contentChanged = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)
