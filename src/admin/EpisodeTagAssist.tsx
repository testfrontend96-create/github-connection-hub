// Podcast tags: automatic keyword and AI scans for new episodes, with manual scans for existing ones.
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { KINDS } from '../lib/contentKinds'
import { entryAbout, mergeMentions, scanMentions, type ScanEntry } from '../lib/mentionScan'
import { MIN_EPISODE_SCAN_WORDS, episodeForMentionScan, episodePlainText, episodeScanDue, episodeWordCount, mergeEpisodeTopic, scanEpisodeTopics, topicAbout, type ScanTopic } from '../lib/episodeTags'
import { canEdit } from './role'
import { FieldInput } from './fields'
import { I } from './icons'
import type { Field } from './schemas'

type Status = { kind: 'idle' | 'busy' | 'done' | 'error'; text: string }
type ChipsField = Extract<Field, { type: 'chips' }>
type Added = { topics: string[]; entities: string[] }
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

export function EpisodeTagAssist({ fields, episode, isNew, onChange }: { fields: Field[]; episode: any; isNew: boolean; onChange: (key: string, next: string[]) => void }) {
  const topicField = fields.find((field): field is ChipsField => field.k === 'topics' && field.type === 'chips')
  const entityField = fields.find((field): field is ChipsField => field.k === 'entities' && field.type === 'chips')
  const topics = useMemo(() => (KINDS.topic.base() as ScanTopic[]), [])
  const entries = useMemo(() => (KINDS.entity.base() as any[]).map(entry => ({ slug: KINDS.entity.key(entry), name: entry.name, aka: entry.aka, summary: entry.summary }) as ScanEntry), [])
  const names = useMemo(() => new Map([...topics.map(topic => [topic.slug, topic.name || topic.slug] as [string, string]), ...entries.map(entry => [entry.slug, entry.name || entry.slug] as [string, string])]), [topics, entries])
  const topicValue: string[] = Array.isArray(episode.topics) ? episode.topics : []
  const entityValue: string[] = Array.isArray(episode.entities) ? episode.entities : []
  const words = episodeWordCount(episode)
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)
  const live = useRef({ episode, topicValue, entityValue, onChange, words })
  live.current = { episode, topicValue, entityValue, onChange, words }
  const scannedAt = useRef<number | null>(topicValue.length || entityValue.length ? words : null)
  const autoStarted = useRef(false)
  const dismissedTopics = useRef<string[]>([])
  const dismissedEntities = useRef<string[]>([])
  const timer = useRef<number | undefined>(undefined)
  const busy = status?.kind === 'busy'

  const list = (slugs: string[]) => slugs.map(slug => names.get(slug) || slug).join(', ')
  const changeTopics = (next: string[]) => {
    const removed = live.current.topicValue.filter(slug => !next.includes(slug))
    dismissedTopics.current = [...dismissedTopics.current.filter(slug => !next.includes(slug)), ...removed]
    onChange('topics', next)
  }
  const changeEntities = (next: string[]) => {
    const removed = live.current.entityValue.filter(slug => !next.includes(slug))
    dismissedEntities.current = [...dismissedEntities.current.filter(slug => !next.includes(slug)), ...removed]
    onChange('entities', next)
  }
  const apply = (foundTopics: string[], foundEntities: string[], respectRemoved: boolean): Added => {
    const topic = mergeEpisodeTopic(live.current.topicValue, foundTopics, respectRemoved ? dismissedTopics.current : [])
    const entity = mergeMentions(live.current.entityValue, foundEntities, respectRemoved ? dismissedEntities.current : [])
    if (topic.added.length) {
      dismissedTopics.current = dismissedTopics.current.filter(slug => !topic.added.includes(slug))
      live.current.topicValue = topic.next
      live.current.onChange('topics', topic.next)
    }
    if (entity.added.length) {
      dismissedEntities.current = dismissedEntities.current.filter(slug => !entity.added.includes(slug))
      live.current.entityValue = entity.next
      live.current.onChange('entities', entity.next)
    }
    return { topics: topic.added, entities: entity.added }
  }
  const combined = (first: Added, second: Added): Added => ({ topics: [...new Set([...first.topics, ...second.topics])], entities: [...new Set([...first.entities, ...second.entities])] })
  const doneText = (added: Added, ai: boolean) => {
    if (!added.topics.length && !added.entities.length) return ai ? 'AI scan finished — no new topics or Insights entries beyond the ones selected.' : 'Scan finished — no new topics or Insights entries found.'
    const parts: string[] = []
    if (added.topics.length) parts.push(`topic ${list(added.topics)}`)
    if (added.entities.length) parts.push(`${plural(added.entities.length, 'Insights entry', 'Insights entries')}: ${list(added.entities)}`)
    return `${ai ? 'AI added' : 'Added'} ${parts.join(' and ')}.`
  }
  const localFound = () => {
    const current = live.current.episode
    return { topics: scanEpisodeTopics(current, topics), entities: scanMentions(episodeForMentionScan(current), entries) }
  }

  const scan = (manual = false) => {
    setStatus({ kind: 'busy', text: `Scanning the episode description for topics and Insights entries…` })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const found = localFound()
      const added = apply(found.topics, found.entities, !manual)
      scannedAt.current = live.current.words
      setStatus({ kind: 'done', text: doneText(added, false) })
    }, 600)
  }

  const scanWithAi = async (automatic = false) => {
    const current = live.current.episode
    setStatus({ kind: 'busy', text: `AI is reading the episode description for meaning… this can take a few seconds.` })
    window.clearTimeout(timer.current)
    const found = localFound()
    const localAdded = apply(found.topics, found.entities, automatic)
    scannedAt.current = live.current.words
    try {
      const { data, error } = await supabase.functions.invoke('suggest-mentions', { body: {
        kind: 'episode',
        title: current.title || '',
        text: episodePlainText(current),
        entries: entries.map(entry => ({ slug: entry.slug, name: entry.name || entry.slug, about: entryAbout(entry) })),
        topics: topics.map(topic => ({ slug: topic.slug, name: topic.name || topic.slug, about: topicAbout(topic) })),
      } })
      if (error) {
        const detail = await (error as any).context?.json?.().catch(() => null)
        throw new Error(detail?.error || 'The AI scan could not finish. Keyword suggestions were kept.')
      }
      const aiAdded = apply(Array.isArray(data?.topics) ? data.topics : [], Array.isArray(data?.slugs) ? data.slugs : [], automatic)
      scannedAt.current = live.current.words
      setStatus({ kind: 'done', text: doneText(combined(localAdded, aiAdded), true) })
    } catch (error: any) {
      setStatus({ kind: 'error', text: error?.message || 'The AI scan could not finish. Keyword suggestions were kept.' })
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

  // A new episode gets one automatic keyword + semantic AI pass as soon as its description is usable.
  useEffect(() => {
    if (!isNew || autoStarted.current || busy || !canEdit() || words < MIN_EPISODE_SCAN_WORDS) return
    const wait = window.setTimeout(() => {
      if (autoStarted.current) return
      autoStarted.current = true
      void scanWithAi(true)
    }, 900)
    return () => window.clearTimeout(wait)
  }, [isNew, words, busy])

  // Existing episodes retain the article-style automatic keyword scan when their tags section is reached.
  useEffect(() => {
    if (isNew || !seen || busy || !canEdit() || !episodeScanDue(words, scannedAt.current)) return
    const wait = window.setTimeout(() => scan(), 600)
    return () => window.clearTimeout(wait)
  }, [isNew, seen, words, busy])

  if (!topicField || !entityField) return null
  const idle = words < MIN_EPISODE_SCAN_WORDS
    ? `The automatic topic and Insights scan starts once the description reaches ${MIN_EPISODE_SCAN_WORDS} words (${words.toLocaleString('en-US')} so far).`
    : isNew ? 'New episodes are scanned automatically for one primary topic and related Insights entries. Add or remove any tag yourself.' : 'Scanned automatically when the description changes significantly. Add or remove any tag yourself.'
  const shown = status || { kind: 'idle', text: idle }
  return (
    <div ref={box} className="adm-scan-wrap adm-episode-tags">
      <div className="adm-scan">
        <p className={`adm-scan-status is-${shown.kind}`} role="status" aria-live="polite">
          {shown.kind === 'busy' && <span className="adm-scan-spinner" aria-hidden="true" />}
          {shown.kind === 'done' && I.check}
          <span>{shown.text}</span>
        </p>
        <div className="adm-scan-actions">
          <button type="button" className="adm-pill" disabled={busy || words < MIN_EPISODE_SCAN_WORDS} onClick={() => scan(true)}>{I.refresh} Scan again</button>
          <button type="button" className="adm-pill adm-scan-ai" disabled={busy || words < MIN_EPISODE_SCAN_WORDS} onClick={() => void scanWithAi()}>{I.spark} Scan with AI</button>
        </div>
      </div>
      <div className="adm-episode-tag-fields">
        <div className="adm-episode-tag-field" data-field="topics">
          <span className="adm-label">{topicField.label}</span>
          <FieldInput f={topicField} value={topicValue} onChange={changeTopics} folder="episode" />
        </div>
        <div className="adm-episode-tag-field" data-field="entities">
          <span className="adm-label">{entityField.label}</span>
          <FieldInput f={entityField} value={entityValue} onChange={changeEntities} folder="episode" />
        </div>
      </div>
    </div>
  )
}
