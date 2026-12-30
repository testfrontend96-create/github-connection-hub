export type PodcastVisit = { query: string; topic: string; scrollY: number }
type VisitStorage = Pick<Storage, 'getItem' | 'setItem'>
const storageKey = (key: string) => `hub:podcast-visit:${key}`

export function readPodcastVisit(storage: VisitStorage, key: string): PodcastVisit | undefined {
  try {
    const raw = storage.getItem(storageKey(key))
    if (!raw) return
    const { query, topic, scrollY } = JSON.parse(raw) as Partial<PodcastVisit>
    if (typeof query !== 'string' || typeof topic !== 'string' ||
      typeof scrollY !== 'number' || !Number.isFinite(scrollY) || scrollY < 0) return
    return { query, topic, scrollY }
  } catch { return }
}

export function savePodcastVisit(storage: VisitStorage, key: string, visit: PodcastVisit) {
  try { storage.setItem(storageKey(key), JSON.stringify(visit)) } catch { /* Storage may be disabled. */ }
}
