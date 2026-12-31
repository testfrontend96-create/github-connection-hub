// Every built-in Insights entry body at once, for Admin's lists and editor.
// Read as text (`?raw`) so these copies stay inside Admin's own code file
// (see articleDetailsAll.ts).
import { provideEntryBodies } from '../lib/contentKinds'

const RAW = import.meta.glob('../data/entry-details/*.json', { eager: true, import: 'default', query: '?raw' }) as Record<string, string>
const parsed = new Map<string, any>()

export const builtInEntryBody = (slug: string): Record<string, any> | undefined => {
  if (!parsed.has(slug)) {
    const text = RAW[`../data/entry-details/${slug}.json`]
    parsed.set(slug, text ? JSON.parse(text) : undefined)
  }
  return parsed.get(slug)
}

/** Admin's lists and editor read whole entries, so the built-in list carries the bodies there.
 *  Called by name from Admin: the build drops an import that is only there for its side effect. */
export const provideWholeEntries = () => provideEntryBodies(builtInEntryBody)
