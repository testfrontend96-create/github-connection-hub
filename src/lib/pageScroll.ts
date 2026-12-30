export type PageScrollStorage = Pick<Storage, 'getItem' | 'setItem'>
const storageKey = (key: string) => `hub:page-scroll:${key}`

export function readPageScroll(storage: PageScrollStorage, key: string): number | undefined {
  try {
    const raw = storage.getItem(storageKey(key))
    if (!raw) return
    const scrollY: unknown = JSON.parse(raw)
    if (typeof scrollY !== 'number' || !Number.isFinite(scrollY) || scrollY < 0) return
    return scrollY
  } catch { return }
}

export function savePageScroll(storage: PageScrollStorage, key: string, scrollY: number) {
  if (!Number.isFinite(scrollY) || scrollY < 0) return
  try { storage.setItem(storageKey(key), JSON.stringify(scrollY)) } catch { /* Storage may be disabled. */ }
}
