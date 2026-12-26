// Knowledge Base mentions for an article: scans the text in the browser when the section is reached, with an AI scan on request.
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { KINDS } from '../lib/contentKinds'
import { MIN_SCAN_WORDS, articlePlainText, articleWordCount, entryAbout, mergeMentions, scanDue, scanMentions, type ScanEntry } from '../lib/mentionScan'
import { canEdit } from './role'
import { FieldInput } from './fields'
import { I } from './icons'
import type { Field } from './schemas'

type Status = { kind: 'idle' | 'busy' | 'done' | 'error'; text: string }
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

export function MentionAssist({ f, article, value, onChange }: { f: Field; article: any; value: string[]; onChange: (next: string[]) => void }) {
  const entries = useMemo(() => (KINDS.entity.base() as any[]).map(entry => ({ slug: KINDS.entity.key(entry), name: entry.name, aka: entry.aka, summary: entry.summary }) as ScanEntry), [])
  const names = useMemo(() => new Map(entries.map(entry => [entry.slug, entry.name || entry.slug])), [entries])
  const words = articleWordCount(article)
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)
  const live = useRef({ article, value, onChange, words })
  live.current = { article, value, onChange, words }
  // Articles that already carry mentions count as scanned at their current length.
  const scannedAt = useRef<number | null>(value.length ? words : null)
  const dismissed = useRef<string[]>([])
  const timer = useRef<number | undefined>(undefined)
  const busy = status?.kind === 'busy'

  const list = (slugs: string[]) => slugs.map(slug => names.get(slug) || slug).join(', ')
  const change = (next: string[]) => {
    const removed = live.current.value.filter(slug => !next.includes(slug))
    dismissed.current = [...dismissed.current.filter(slug => !next.includes(slug)), ...removed]
    onChange(next)
  }
  const apply = (found: string[], respectRemoved: boolean) => {
    const { next, added } = mergeMentions(live.current.value, found, respectRemoved ? dismissed.current : [])
    if (added.length) { dismissed.current = dismissed.current.filter(slug => !added.includes(slug)); live.current.onChange(next) }
    return added
  }

  const scan = (manual = false) => {
    const count = live.current.words
    setStatus({ kind: 'busy', text: `Scanning ${plural(count, 'word', 'words')} for Insights entries…` })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const added = apply(scanMentions(live.current.article, entries), !manual)
      scannedAt.current = live.current.words
      setStatus({ kind: 'done', text: added.length ? `Added ${plural(added.length, 'entry', 'entries')} the article names or is about: ${list(added)}.` : 'Scan finished — no new entries found. Mentions are up to date.' })
    }, 700)
  }

  const scanWithAi = async () => {
    const { article: current, words: count } = live.current
    setStatus({ kind: 'busy', text: `AI is reading ${plural(count, 'word', 'words')} for meaning… this can take a few seconds.` })
    window.clearTimeout(timer.current)
    try {
      const { data, error } = await supabase.functions.invoke('suggest-mentions', { body: { title: current.title || '', text: articlePlainText(current), entries: entries.map(entry => ({ slug: entry.slug, name: entry.name || entry.slug, about: entryAbout(entry) })) } })
      if (error) {
        const detail = await (error as any).context?.json?.().catch(() => null)
        throw new Error(detail?.error || 'The AI scan could not finish. Your mentions were left as they are.')
      }
      const added = apply(Array.isArray(data?.slugs) ? data.slugs : [], false)
      scannedAt.current = live.current.words
      setStatus({ kind: 'done', text: added.length ? `AI added ${plural(added.length, 'entry', 'entries')}: ${list(added)}.` : 'AI scan finished — it found no entries beyond the ones selected.' })
    } catch (error: any) {
      setStatus({ kind: 'error', text: error?.message || 'The AI scan could not finish. Your mentions were left as they are.' })
    }
  }

  useEffect(() => {
    const node = box.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setSeen(!!entry?.isIntersecting), { threshold: 0.2 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  // Runs when the section is on screen and the text is long enough and new, or has changed a lot since the last scan.
  useEffect(() => {
    if (!seen || busy || !canEdit() || !scanDue(words, scannedAt.current)) return
    const wait = window.setTimeout(() => scan(), 600)
    return () => window.clearTimeout(wait)
  }, [seen, words, busy])

  const idle = words < MIN_SCAN_WORDS
    ? `The automatic scan starts once the article reaches ${MIN_SCAN_WORDS} words (${words.toLocaleString('en-US')} so far).`
    : 'Scanned automatically when the article text changes significantly. Add or remove any entry yourself.'
  const shown = status || { kind: 'idle', text: idle }
  return (
    <div ref={box} className="adm-scan-wrap">
      <div className="adm-scan">
        <p className={`adm-scan-status is-${shown.kind}`} role="status" aria-live="polite">
          {shown.kind === 'busy' && <span className="adm-scan-spinner" aria-hidden="true" />}
          {shown.kind === 'done' && I.check}
          <span>{shown.text}</span>
        </p>
        <div className="adm-scan-actions">
          <button type="button" className="adm-pill" disabled={busy || words < 50} onClick={() => scan(true)}>{I.refresh} Scan again</button>
          <button type="button" className="adm-pill adm-scan-ai" disabled={busy || words < 50} onClick={scanWithAi}>{I.spark} Scan with AI</button>
        </div>
      </div>
      <FieldInput f={f} value={value} onChange={change} folder="article" />
    </div>
  )
}
