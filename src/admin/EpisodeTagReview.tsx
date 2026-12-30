// One-time episode tag suggestions are kept in a non-public review setting until the editor publishes them.
import { useEffect, useRef } from 'react'
import { supabase } from '../integrations/supabase/client'
import { KINDS } from '../lib/contentKinds'
import { episodeNeedsTags, mergeEpisodeTopic } from '../lib/episodeTags'
import { mergeMentions } from '../lib/mentionScan'
import type { ContentRow } from '../lib/remote'
import { useDrafts } from './Drafts'
import { canEdit } from './role'

type ReviewSuggestion = { slug: string; topics: string[]; entities: string[] }
type Props = { rows: ContentRow[]; write: (slug: string, patch: Partial<ContentRow>, action: string) => Promise<unknown> }
const tags = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && !!item.trim()) : []
const suggestionsOf = (value: any): ReviewSuggestion[] => Array.isArray(value?.suggestions)
  ? value.suggestions.filter((item: any) => item && typeof item.slug === 'string').map((item: any) => ({ slug: item.slug, topics: tags(item.topics), entities: tags(item.entities) }))
  : []

export function EpisodeTagReview({ rows, write }: Props) {
  const { stage } = useDrafts()
  const started = useRef(false)
  useEffect(() => {
    if (started.current || !canEdit()) return
    let active = true
    supabase.from('site_settings').select('value').eq('key', 'episode_tag_review').maybeSingle().then(async ({ data, error }) => {
      if (!active || error) return
      if (started.current) return
      started.current = true
      const suggestions = suggestionsOf(data?.value)
      if (!suggestions.length) return
      const episodes = KINDS.episode.base()
      for (const suggestion of suggestions) {
        const row = rows.find(item => item.slug === suggestion.slug)
        const base = episodes.find(item => KINDS.episode.key(item) === suggestion.slug)
        const current = { ...(base || {}), ...(row?.data || {}) }
        if (!episodeNeedsTags(current)) continue
        const topics = mergeEpisodeTopic(tags(current['topics']), suggestion.topics).next
        const entities = mergeMentions(tags(current['entities']), suggestion.entities).next
        if (topics.length === tags(current['topics']).length && entities.length === tags(current['entities']).length) continue
        await write(suggestion.slug, { data: { ...(row?.data || {}), topics, entities } }, 'edit')
      }
      // Publishing the reviewed content also removes this one-time review payload.
      stage({ table: 'site_settings', key: 'episode_tag_review', operation: 'delete' })
    })
    return () => { active = false }
  }, [rows, write, stage])
  return null
}
