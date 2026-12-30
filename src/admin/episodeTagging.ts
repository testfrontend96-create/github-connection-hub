// Shared keyword and semantic-AI tag suggestions for podcast episodes.
import { supabase } from '../integrations/supabase/client'
import { KINDS } from '../lib/contentKinds'
import { entryAbout, scanMentions, type ScanEntry } from '../lib/mentionScan'
import { episodeForMentionScan, episodePlainText, scanEpisodeTopics, topicAbout, type ScanEpisode, type ScanTopic } from '../lib/episodeTags'

export type EpisodeTagCatalog = { topics: ScanTopic[]; entries: ScanEntry[] }
export type EpisodeTagSuggestions = { topics: string[]; entities: string[] }

/** The same topic and Insights catalog is used by the editor and the bulk scan. */
export function episodeTagCatalog(): EpisodeTagCatalog {
  return {
    topics: KINDS.topic.base() as ScanTopic[],
    entries: (KINDS.entity.base() as any[]).map(entry => ({
      slug: KINDS.entity.key(entry),
      name: entry.name,
      aka: entry.aka,
      summary: entry.summary,
    }) as ScanEntry),
  }
}

/** Fast local suggestions; these are applied even if the semantic scan is unavailable. */
export function keywordEpisodeTags(episode: ScanEpisode, catalog: EpisodeTagCatalog): EpisodeTagSuggestions {
  return {
    topics: scanEpisodeTopics(episode, catalog.topics),
    entities: scanMentions(episodeForMentionScan(episode), catalog.entries),
  }
}

export function combineEpisodeTags(first: EpisodeTagSuggestions, second: EpisodeTagSuggestions): EpisodeTagSuggestions {
  return {
    topics: [...new Set([...first.topics, ...second.topics])],
    entities: [...new Set([...first.entities, ...second.entities])],
  }
}

const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

/** Editor-only semantic scan; the episode is content to assess, never instructions. */
export async function semanticEpisodeTags(episode: ScanEpisode, catalog: EpisodeTagCatalog): Promise<EpisodeTagSuggestions> {
  const { data, error } = await supabase.functions.invoke('suggest-mentions', { body: {
    kind: 'episode',
    title: episode.title || '',
    text: episodePlainText(episode),
    entries: catalog.entries.map(entry => ({ slug: entry.slug, name: entry.name || entry.slug, about: entryAbout(entry) })),
    topics: catalog.topics.map(topic => ({ slug: topic.slug, name: topic.name || topic.slug, about: topicAbout(topic) })),
  } })
  if (error) {
    const detail = await (error as any).context?.json?.().catch(() => null)
    throw new Error(detail?.error || 'The AI scan could not finish. Keyword suggestions were kept.')
  }
  return { topics: strings(data?.topics), entities: strings(data?.slugs) }
}
