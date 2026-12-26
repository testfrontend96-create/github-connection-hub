export type EpisodeDescriptionBlock =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'unordered-list' | 'ordered-list'; items: string[] }

const bullet = /^([•▪◦‣*-]|\d+[.)])\s+(.+)$/

/** Preserve Simplecast's paragraph, soft-line-break and list structure as text blocks. */
export function parseEpisodeDescription(description: string): EpisodeDescriptionBlock[] {
  const blocks: EpisodeDescriptionBlock[] = []
  let paragraph: string[] = []
  let list: Extract<EpisodeDescriptionBlock, { items: string[] }> | null = null

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', lines: paragraph })
    paragraph = []
  }
  const flushList = () => {
    if (list?.items.length) blocks.push(list)
    list = null
  }

  for (const rawLine of String(description || '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      flushParagraph()
      continue
    }

    const match = line.match(bullet)
    if (match) {
      flushParagraph()
      const type = /^\d/.test(match[1] ?? '') ? 'ordered-list' : 'unordered-list'
      if (!list || list.type !== type) {
        flushList()
        list = { type, items: [] }
      }
      list.items.push((match[2] ?? '').trim())
      continue
    }

    flushList()
    paragraph.push(line)
  }

  flushParagraph()
  flushList()
  return blocks
}
