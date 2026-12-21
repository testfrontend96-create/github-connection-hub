/** Open is a presentation state; the saved profile remains intact. */
export const isOpenBiohacker = (entry: { open?: unknown }) => entry.open === true
export const biohackerEntryName = (entry: { open?: unknown; name?: string }) => isOpenBiohacker(entry) ? 'Open' : entry.name || ''