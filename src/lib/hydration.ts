import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** False on the server and while the server-drawn page is being taken over, true afterwards.
 *  Anything read from the browser (saved visits, storage) must wait for it, so the
 *  first draw in the browser matches what the server sent. */
export const useHydrated = (): boolean => useSyncExternalStore(subscribe, () => true, () => false)

/** A repeatable random source: the server and the browser draw the same picks from one seed. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
