// Built-in Insights entry bodies and key facts, one file per entry, loaded on
// demand: the entry page's loader reads its own, and only Admin reads them all
// (`admin/entryDetailsAll.ts`), so no other page downloads this text.
const DETAILS = import.meta.glob('../data/entry-details/*.json', { import: 'default' }) as Record<string, () => Promise<any>>

/** The built-in `{ keyFacts, blocks }` for `slug`, or null when the entry has none. */
export const loadBuiltInEntry = async (slug: string): Promise<Record<string, any> | null> =>
  (await DETAILS[`../data/entry-details/${slug}.json`]?.()) ?? null
