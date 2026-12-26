// Converts an article body between the saved block list and the single
// rich-text document the admin edits. The saved format stays the block list,
// so the public article page renders rich-edited and older articles alike.

type J = any
const headingId = (s: string) => s.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80)
/** Older articles save the "How to start" label as this opening of the paragraph itself. */
export const HOW_TO = /^(\s*how to start\s*:\s*)/i
const HOW_LABEL = 'How to start'
/** A grey quote box: its small label line (kept even when empty, so it can be typed in) and its text. */
const quote = (label: string, text: string, t = 'p') => ({ type: 'blockquote', content: [{ type: 'quoteLabel', attrs: { t }, ...(label ? { content: textNode(label) } : {}) }, para(text)] })
const INLINE = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g

/** Saved inline text ([text](url), **bold**) → editor text pieces. */
export function inlineToNodes(text: string, marks: J[] = []): J[] {
  const out: J[] = []
  const push = (t: string, m: J[]) => { if (t) out.push(m.length ? { type: 'text', text: t, marks: m } : { type: 'text', text: t }) }
  const re = new RegExp(INLINE.source, 'g')
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(text || ''))) {
    push(text.slice(last, m.index), marks)
    if (m[1]) out.push(...inlineToNodes(m[1], [...marks, { type: 'link', attrs: { href: m[2] } }]))
    else push(m[3] ?? '', [...marks, { type: 'bold' }])
    last = m.index + m[0].length
  }
  push((text || '').slice(last), marks)
  return out
}

const has = (n: J, type: string) => (n.marks || []).find((k: J) => k.type === type)
const boldRuns = (nodes: J[]) => {
  let out = '', open = false
  for (const n of nodes) {
    const b = !!has(n, 'bold')
    if (b !== open) { out += '**'; open = b }
    out += n.text
  }
  return out + (open ? '**' : '')
}

/** Editor text pieces → saved inline text. */
export function nodesToInline(nodes: J[] = []): string {
  const flat = nodes.map((n) => (n.type === 'text' ? n : { type: 'text', text: n.type === 'hardBreak' ? ' ' : '' })).filter((n) => n.text)
  let out = ''
  for (let i = 0; i < flat.length;) {
    const href = has(flat[i], 'link')?.attrs?.href || ''
    let j = i
    while (j < flat.length && (has(flat[j], 'link')?.attrs?.href || '') === href) j++
    const inner = boldRuns(flat.slice(i, j))
    out += href ? `[${inner}](${href})` : inner
    i = j
  }
  return out
}

const plain = (n: J): string => (n.type === 'text' ? n.text : (n.content || []).map(plain).join(n.type === 'paragraph' ? '' : ' '))
const para = (text: string) => { const c = inlineToNodes(text); return c.length ? { type: 'paragraph', content: c } : { type: 'paragraph' } }
const textNode = (text: string) => (text ? [{ type: 'text', text }] : undefined)
const listItems = (node: J): string[] => (node.content || []).flatMap((li: J) => {
  const own = (li.content || []).filter((c: J) => c.type === 'paragraph').map((p: J) => nodesToInline(p.content)).filter(Boolean).join(' ')
  const nested = (li.content || []).filter((c: J) => /List$/.test(c.type)).flatMap(listItems)
  return [...(own.trim() ? [own.trim()] : []), ...nested]
})

/** How many numbers a numbered list uses up, counting indented items. */
export const listSize = (node: J): number => (node.content || []).reduce((n: number, li: J) => n + 1 + (li.content || []).filter((c: J) => /List$/.test(c.type)).reduce((k: number, l: J) => k + listSize(l), 0), 0)

export function blocksToDoc(blocks: J[] = []): J {
  let n = 0
  const content = blocks.map((b) => {
    switch (b.t) {
      case 'h2': n = 0; return { type: 'heading', attrs: { level: 2, id: b.id || null }, content: textNode(b.text || '') }
      case 'h3': case 'h4': return { type: 'heading', attrs: { level: 3 }, content: textNode(b.text || '') }
      case 'p': case 'note': {
        const how = (b.text || '').match(HOW_TO)
        if (how) return quote(HOW_LABEL, b.text.slice(how[1].length), b.t)
        return b.t === 'p' ? para(b.text || '') : quote(b.label || '', b.text || '')
      }
      case 'ul': case 'ol': {
        const items = (b.items || []).map((x: string) => ({ type: 'listItem', content: [para(x)] }))
        if (!items.length) items.push({ type: 'listItem', content: [{ type: 'paragraph' }] })
        if (b.t === 'ul') return { type: 'bulletList', content: items }
        const start = n + 1
        n += items.length
        return { type: 'orderedList', attrs: { start }, content: items }
      }
      case 'img': return { type: 'image', attrs: { src: b.src || '', alt: b.alt || '', caption: b.caption || '' } }
      case 'table': return {
        type: 'table',
        content: (b.rows || []).map((r: string[], i: number) => ({ type: 'tableRow', content: r.map((c) => ({ type: i === 0 ? 'tableHeader' : 'tableCell', content: [c ? { type: 'paragraph', content: textNode(c) } : { type: 'paragraph' }] })) })),
      }
      default: return { type: 'embed', attrs: { kind: b.t, data: JSON.stringify(b) } }
    }
  })
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

export function docToBlocks(doc: J): J[] {
  const out: J[] = []
  const ids = new Set<string>()
  const walk = (nodes: J[], quoted = false) => {
    for (const node of nodes || []) {
      switch (node.type) {
        case 'heading': {
          const text = plain(node).trim()
          if (!text) break
          if (node.attrs?.level !== 2) { out.push({ t: 'h3', text }); break }
          // A heading keeps the anchor it was saved with, so links to it survive; a new or split-off one gets its own.
          const kept = node.attrs?.id
          const id = kept && !ids.has(kept) ? kept : headingId(text)
          ids.add(id)
          out.push({ t: 'h2', text, id })
          break
        }
        case 'paragraph': {
          const text = nodesToInline(node.content).trim()
          if (text) out.push({ t: quoted ? 'note' : 'p', text })
          break
        }
        case 'quoteLabel': {
          const text = plain(node).trim()
          if (text) out.push({ t: 'p', text })
          break
        }
        case 'blockquote': {
          // The label belongs to the first paragraph of the box; "How to start" keeps the older saved form.
          let label = '', kind = 'p'
          for (const child of node.content || []) {
            if (child.type === 'quoteLabel') { label = plain(child).trim(); kind = child.attrs?.t === 'note' ? 'note' : 'p'; continue }
            if (child.type !== 'paragraph') { walk([child], true); continue }
            const text = nodesToInline(child.content).trim()
            if (!text) continue
            if (label.toLowerCase() === HOW_LABEL.toLowerCase()) out.push({ t: kind, text: `${HOW_LABEL}: ${text}` })
            else out.push(label ? { t: 'note', label, text } : { t: 'note', text })
            label = ''
          }
          break
        }
        case 'bulletList': case 'orderedList': {
          const items = listItems(node)
          if (items.length) out.push({ t: node.type === 'bulletList' ? 'ul' : 'ol', items })
          break
        }
        case 'image': if (node.attrs?.src) out.push({ t: 'img', src: node.attrs.src, alt: node.attrs.alt || '', ...(node.attrs.caption?.trim() ? { caption: node.attrs.caption.trim() } : {}) }); break
        case 'table': {
          const rows = (node.content || []).map((r: J) => (r.content || []).map((c: J) => plain(c).trim()))
          if (rows.length) out.push({ t: 'table', rows })
          break
        }
        case 'embed': try { out.push(JSON.parse(node.attrs.data)) } catch { /* nothing to keep */ } break
      }
    }
  }
  walk(doc?.content)
  return out
}
