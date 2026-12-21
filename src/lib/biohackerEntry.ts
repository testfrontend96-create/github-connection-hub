/** Open is a presentation state; the saved profile remains intact. */
export const isOpenBiohacker = (entry: { open?: unknown }) => entry.open === true
export const biohackerEntryName = (entry: { open?: unknown; name?: string }) => isOpenBiohacker(entry) ? 'Open' : entry.name || ''

export function sortBiohackerEntries<T extends { open?: unknown; name?: string }>(entries: T[], direction: 'az' | 'za', nameKey: (entry: T) => string): T[] {
  const profiles = entries.filter(entry => !isOpenBiohacker(entry))
    .sort((a, b) => (direction === 'za' ? -1 : 1) * nameKey(a).localeCompare(nameKey(b)))
  return [...profiles, ...entries.filter(isOpenBiohacker)]
}