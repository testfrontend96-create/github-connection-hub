// One-page rich text editor for an article body. It edits a single document and
// hands back the same block list the article page already renders (richBody.ts).
import { useRef, useState, type ReactNode } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { Extension, Node, mergeAttributes } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import { blocksToDoc, docToBlocks, listSize } from './richBody'
import { uploadImage } from './media'
import { canEdit } from './role'
import { I } from './icons'
import { A, articles } from '../lib/data'
import { editorPictureAttrs, editorPictureSaved } from '../lib/images'

const TOOL_ICONS: Record<string, ReactNode> = {
  Text: I.text, Heading: I.heading, 'Sub-heading': I.subheading, Bold: I.bold,
  Link: I.link, Bullets: I.bullets, Numbers: I.numbers, Quote: I.quote,
  Image: I.image, Table: I.table, Video: I.video, 'Article card': I.card, 'Subscribe box': I.mail,
  'Events promo': I.calendar, 'Academy promo': I.academy, Undo: I.undo,
  'Add row': I.rowAdd, 'Add column': I.columnAdd,
  'Remove row': I.rowRemove, 'Remove column': I.columnRemove,
  'Remove table': I.trash, 'Remove image': I.trash, Apply: I.check, Cancel: I.x,
}

const EMBED_LABEL: Record<string, string> = { events: 'Upcoming events promo appears here', academy: 'Longevity Science Academy promo appears here', newsletter: 'Subscribe box appears here (instead of under the opening paragraph)' }
const embedLabel = (kind: string, data: string) => {
  if (kind === 'video') { try { return `YouTube video · ${JSON.parse(data).id || 'no link yet'}` } catch { return 'YouTube video' } }
  if (kind === 'article') { try { const slug = JSON.parse(data).slug; return `Article card · ${A[slug]?.['title'] || slug}` } catch { return 'Article card' } }
  return EMBED_LABEL[kind] || 'Special section (kept as it is)'
}

/** Promos, videos and anything else that is placed, not typed. */
const Embed = Node.create({
  name: 'embed', group: 'block', atom: true, selectable: true, draggable: true,
  addAttributes() {
    return {
      kind: { default: 'events', parseHTML: (el) => el.getAttribute('data-embed'), renderHTML: (a) => ({ 'data-embed': a['kind'] }) },
      data: { default: '{}', parseHTML: (el) => el.getAttribute('data-json'), renderHTML: (a) => ({ 'data-json': a['data'] }) },
    }
  },
  parseHTML() { return [{ tag: 'div[data-embed]' }] },
  renderHTML({ HTMLAttributes, node }) { return ['div', mergeAttributes(HTMLAttributes, { class: 'adm-rich-embed', 'data-label': embedLabel(node.attrs['kind'], node.attrs['data']) })] },
})

/** The small label line at the top of a quote box ("How to start", or anything typed). */
const QuoteLabel = Node.create({
  name: 'quoteLabel', group: 'block', content: 'text*', marks: '', defining: true,
  addAttributes() { return { t: { default: 'p', rendered: false } } },
  parseHTML() { return [{ tag: 'div[data-quote-label]' }] },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { 'data-quote-label': '', class: 'adm-rich-label' }), 0] },
  addKeyboardShortcuts() {
    return {
      // Enter leaves the label for the quote text instead of making a second label.
      Enter: ({ editor }) => {
        const { $from } = editor.state.selection
        if ($from.parent.type.name !== 'quoteLabel') return false
        const after = $from.after()
        if (after >= editor.state.doc.content.size || !editor.state.doc.nodeAt(after)?.isTextblock) return true
        return editor.commands.setTextSelection(after + 1)
      },
    }
  },
})

/** Pictures carry an optional caption shown beneath them. */
const Picture = Image.extend({
  addAttributes() {
    return { ...this.parent?.(), src: { default: null, parseHTML: editorPictureSaved, renderHTML: (a) => editorPictureAttrs(a['src']) }, caption: { default: '', parseHTML: (el) => el.getAttribute('data-caption') || '', renderHTML: (a) => (a['caption'] ? { 'data-caption': a['caption'] } : {}) } }
  },
  renderHTML({ HTMLAttributes, node }) { return ['figure', { class: 'adm-rich-fig' }, ['img', mergeAttributes(HTMLAttributes)], ['figcaption', {}, node.attrs['caption'] || '']] },
})

/** Section headings remember their saved anchor so links to them keep working. */
const HeadingAnchor = Extension.create({
  name: 'headingAnchor',
  addGlobalAttributes() { return [{ types: ['heading'], attributes: { id: { default: null, rendered: false } } }] },
})

/** Numbered lists count on through a section and restart after a section heading, as on the article page. */
const ListNumbers = Extension.create({
  name: 'listNumbers',
  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction(trs, _old, state) {
        if (!trs.some((t) => t.docChanged)) return null
        let n = 0
        let tr: typeof state.tr | null = null
        state.doc.forEach((node, pos) => {
          if (node.type.name === 'heading' && node.attrs['level'] === 2) n = 0
          if (node.type.name !== 'orderedList') return
          if (node.attrs['start'] !== n + 1) tr = (tr || state.tr).setNodeMarkup(pos, undefined, { ...node.attrs, start: n + 1 })
          n += listSize(node.toJSON())
        })
        return tr
      },
    })]
  },
})

const ASK = {
  link: ['Link address', 'https://… (leave empty to remove the link)'],
  video: ['YouTube link', 'YouTube link'],
  article: ['Article to feature', 'Start typing an article title, then pick it from the list'],
}
const videoId = (v: string) => v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] || (/^[\w-]{11}$/.test(v.trim()) ? v.trim() : '')

/** `entry` is a Knowledge Base entry: the same editor without the Blog-only promo boxes. */
export function RichBody({ value, onChange, entry }: { value: any[]; onChange: (v: any[]) => void; entry?: boolean }) {
  const file = useRef<HTMLInputElement>(null)
  const [ask, setAsk] = useState<null | { kind: 'link' | 'video' | 'article'; text: string }>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const editor = useEditor({
    editable: canEdit(),
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, italic: false, strike: false, code: false, codeBlock: false, horizontalRule: false, underline: false, link: { openOnClick: false } }),
      Picture, TableKit.configure({ table: { resizable: false } }), Embed, QuoteLabel, HeadingAnchor, ListNumbers,
    ],
    content: blocksToDoc(value),
    editorProps: {
      attributes: { class: 'adm-rich-page', 'aria-label': entry ? 'Entry body' : 'Article body' },
      handlePaste: (_v, e) => takeFiles(e.clipboardData?.files),
      handleDrop: (_v, e) => takeFiles((e as DragEvent).dataTransfer?.files),
    },
    onUpdate: ({ editor }) => onChange(docToBlocks(editor.getJSON())),
  })

  const addImages = async (files: File[]) => {
    setBusy(true); setErr('')
    try { for (const f of files) editor?.chain().focus().setImage({ src: await uploadImage(f, entry ? 'entity' : 'articles'), alt: '' }).run() } catch (e: any) { setErr(e.message || 'Upload failed') }
    setBusy(false)
  }
  function takeFiles(list?: FileList | null) {
    const imgs = Array.from(list || []).filter((f) => f.type.startsWith('image/'))
    if (!imgs.length) return false
    addImages(imgs)
    return true
  }
  if (!editor) return null

  const on = (name: string, attrs?: any) => editor.isActive(name, attrs)
  const Btn = ({ label, tip, active, run, children }: { label: string; tip: string; active?: boolean; run: () => void; children?: ReactNode }) => (
    <button type="button" className={'adm-rich-btn' + (active ? ' is-on' : '')} aria-label={label} aria-pressed={active} data-tip={tip} onMouseDown={(e) => e.preventDefault()} onClick={run}>{TOOL_ICONS[label]}{children ?? label}</button>
  )
  const c = () => editor.chain().focus()
  const place = (b: any) => { c().insertContent({ type: 'embed', attrs: { kind: b.t, data: JSON.stringify(b) } }).run() }
  const apply = () => {
    if (!ask) return
    const text = ask.text.trim()
    if (ask.kind === 'link') { if (text) c().extendMarkRange('link').setLink({ href: /^(https?:|mailto:|\/|#)/.test(text) ? text : 'https://' + text }).run(); else c().extendMarkRange('link').unsetLink().run() }
    else if (ask.kind === 'article') {
      const q = text.toLowerCase()
      const hit = articles.find((a: any) => a.title.toLowerCase() === q || a.slug === q) || (q && articles.find((a: any) => a.title.toLowerCase().includes(q)))
      if (!hit) return setErr('Pick an article from the list.')
      place({ t: 'article', slug: hit['slug'] })
    }
    else { const id = videoId(text); if (!id) return setErr('Paste a YouTube link.'); place({ t: 'video', id }) }
    setErr(''); setAsk(null)
  }
  /** Quote on: wrap and add the label line. Quote off: drop the label line, then unwrap. */
  const toggleQuote = () => {
    const { $from } = editor.state.selection
    let d = $from.depth
    while (d > 0 && $from.node(d).type.name !== 'blockquote') d--
    if (!d) {
      c().toggleBlockquote().command(({ tr, state }) => {
        const $f = tr.selection.$from
        let k = $f.depth
        while (k > 0 && $f.node(k).type.name !== 'blockquote') k--
        const label = state.schema.nodes['quoteLabel']
        if (k && label && $f.node(k).firstChild?.type.name !== 'quoteLabel') tr.insert($f.before(k) + 1, label.create())
        return true
      }).run()
      return
    }
    const box = $from.node(d), pos = $from.before(d), first = box.firstChild
    if (first?.type.name !== 'quoteLabel') c().toggleBlockquote().run()
    else if (box.childCount === 1) c().deleteRange({ from: pos, to: pos + box.nodeSize }).run()
    else c().deleteRange({ from: pos + 1, to: pos + 1 + first.nodeSize }).toggleBlockquote().run()
  }
  const image = on('image')

  return (
    <div className="adm-rich">
      <div className="adm-rich-bar" role="toolbar" aria-label="Formatting">
        <Btn label="Text" tip="Normal paragraph" active={on('paragraph') && !on('blockquote') && !on('bulletList') && !on('orderedList')} run={() => c().setParagraph().run()} />
        <Btn label="Heading" tip={entry ? 'Section heading' : "Section heading — also listed in the article's contents"} active={on('heading', { level: 2 })} run={() => c().toggleHeading({ level: 2 }).run()} />
        <Btn label="Sub-heading" tip="Smaller heading inside a section" active={on('heading', { level: 3 })} run={() => c().toggleHeading({ level: 3 }).run()} />
        <i />
        <Btn label="Bold" tip="Bold" active={on('bold')} run={() => c().toggleBold().run()}><span className="sr-only">Bold</span></Btn>
        <Btn label="Link" tip="Add or change a link" active={on('link')} run={() => setAsk({ kind: 'link', text: editor.getAttributes('link')['href'] || '' })} />
        <i />
        <Btn label="Bullets" tip="Bullet list" active={on('bulletList')} run={() => c().toggleBulletList().run()} />
        <Btn label="Numbers" tip="Numbered list" active={on('orderedList')} run={() => c().toggleOrderedList().run()} />
        <Btn label="Quote" tip="Place this paragraph or selected paragraphs in a grey quote box with an optional small label on top; click again to remove" active={on('blockquote')} run={toggleQuote} />
        <i />
        <Btn label="Image" tip="Upload a picture — you can also paste or drop one" run={() => file.current?.click()} />
        <Btn label="Table" tip="Insert a table" run={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
        <i />
        <Btn label="Video" tip="Place a YouTube video" run={() => setAsk({ kind: 'video', text: '' })} />
        <Btn label="Article card" tip="Feature an article with its picture, title and summary" run={() => setAsk({ kind: 'article', text: '' })} />
        {!entry && <><Btn label="Subscribe box" tip="Place the subscribe box here instead of under the opening paragraph" run={() => place({ t: 'newsletter' })} />
        <Btn label="Events promo" tip="Place the Upcoming events promo" run={() => place({ t: 'events' })} />
        <Btn label="Academy promo" tip="Place the Longevity Science Academy promo" run={() => place({ t: 'academy' })} /></>}
        <span className="adm-grow" />
        <Btn label="Undo" tip="Undo" run={() => c().undo().run()}><span className="sr-only">Undo</span></Btn>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { takeFiles(e.target.files); e.target.value = '' }} />
      </div>
      {on('table') && (
        <div className="adm-rich-bar adm-rich-bar--sub" role="toolbar" aria-label="Table">
          <span className="adm-hint">Table</span>
          <Btn label="Add row" tip="Add a row below" run={() => c().addRowAfter().run()} />
          <Btn label="Add column" tip="Add a column to the right" run={() => c().addColumnAfter().run()} />
          <Btn label="Remove row" tip="Remove this row" run={() => c().deleteRow().run()} />
          <Btn label="Remove column" tip="Remove this column" run={() => c().deleteColumn().run()} />
          <Btn label="Remove table" tip="Remove the whole table" run={() => c().deleteTable().run()} />
        </div>
      )}
      {image && (
        <div className="adm-rich-bar adm-rich-bar--sub">
          <span className="adm-hint">Image</span>
          <input className="adm-field adm-field--sm" aria-label="Image description" placeholder="Image description (alt text)" value={editor.getAttributes('image')['alt'] || ''} onChange={(e) => editor.commands.updateAttributes('image', { alt: e.target.value })} />
          <input className="adm-field adm-field--sm" aria-label="Image caption" placeholder="Caption shown under the picture (optional)" value={editor.getAttributes('image')['caption'] || ''} onChange={(e) => editor.commands.updateAttributes('image', { caption: e.target.value })} />
          <Btn label="Remove image" tip="Remove this picture" run={() => c().deleteSelection().run()} />
        </div>
      )}
      {ask && (
        <div className="adm-rich-bar adm-rich-bar--sub">
          <input className="adm-field adm-field--sm" autoFocus list={ask.kind === 'article' ? 'adm-rich-articles' : undefined} aria-label={ASK[ask.kind][0]} placeholder={ASK[ask.kind][1]} value={ask.text}
            onChange={(e) => setAsk({ ...ask, text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply() } if (e.key === 'Escape') { e.stopPropagation(); setAsk(null) } }} />
          {ask.kind === 'article' && <datalist id="adm-rich-articles">{articles.map((a: any) => <option key={a.slug} value={a.title} />)}</datalist>}
          <Btn label="Apply" tip="Apply" run={apply} />
          <Btn label="Cancel" tip="Cancel" run={() => { setAsk(null); setErr('') }} />
        </div>
      )}
      <EditorContent editor={editor} className="adm-rich-scroll" />
      {busy && <p className="adm-hint">Uploading image…</p>}
      {err && <p className="adm-err">{err}</p>}
    </div>
  )
}
