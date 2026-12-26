// A Knowledge Base entry's body is the same block list a Blog article uses
// (h2, p, ul, …). Entries saved before that still carry headed `sections`;
// they are read as blocks here so no saved text or list is lost.
type Any = Record<string, any>

const headingId = (s: string) => s.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80)

/** Older headed sections ({ h, body: paragraphs } or { h, list: bullets }) → blocks. */
export function sectionsToBlocks(sections: Any[] = []): Any[] {
  const out: Any[] = []
  const ids = new Set<string>()
  for (const s of sections || []) {
    const text = String(s?.['h'] || '').trim()
    if (text) {
      let id = headingId(text)
      for (let n = 2; ids.has(id); n++) id = `${headingId(text)}-${n}`
      ids.add(id)
      out.push({ t: 'h2', text, id })
    }
    for (const p of [].concat(s?.['body'] ?? [])) if (String(p ?? '').trim()) out.push({ t: 'p', text: String(p).trim() })
    const items = (s?.['list'] || []).map((x: any) => String(x ?? '').trim()).filter(Boolean)
    if (items.length) out.push({ t: 'ul', items })
  }
  return out
}

/** The entry's body blocks, whichever way it was saved. */
export const entryBlocks = (e: Any | undefined): Any[] => (Array.isArray(e?.['blocks']) ? e!['blocks'] : sectionsToBlocks(e?.['sections']))

/** A saved entry that still has `sections` is handed on with `blocks` instead. */
export function upgradeEntry<T extends Any>(data: T): T {
  if (!data || !('sections' in data)) return data
  const { sections, ...rest } = data
  return (Array.isArray(rest['blocks']) ? rest : { ...rest, blocks: sectionsToBlocks(sections) }) as T
}
