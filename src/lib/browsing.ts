import { APPLE_SHOW_URL, canonicalAppleUrl, platformLinksFor } from './platformCatalog'
import { savedYouTubeEpisode } from '../../supabase/functions/_shared/youtube'
import { findSpotifyEpisode } from '../../supabase/functions/_shared/spotify'
type Content = Record<string, any>
export const BLOG_INITIAL_ARTICLE_COUNT = 5 * 3
export const BLOG_MORE_ARTICLE_COUNT = 5 * 3
export const moreBlogArticles = (shown: number) => shown + BLOG_MORE_ARTICLE_COUNT

export const normalizeSearch = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const matchesSearch = (values: string[], query: string) => normalizeSearch(values.join(' ')).includes(normalizeSearch(query.trim()))
export const guideUrl = (slug: string) => `/knowledge-base?type=howto#${slug}`

export function filterArticles(items: Content[], query: string, category: string) {
  return items.filter(item => (category === 'all' || (item.categories || []).includes(category)) &&
    matchesSearch([item.title, item.excerpt, ...(item.categories || []), ...(item.topics || [])], query))
}

export function filterKnowledge(items: Content[], query: string, type: string, topic: string) {
  return items.filter(item => (type === 'all' || item.type === type) &&
    (topic === 'all' || (item.topics || []).includes(topic)) &&
    matchesSearch([item.name, item.summary, ...(item.aka || [])], query))
}

export function articleTopic(item: Content, topics: Record<string, Content>) {
  const topic = (item.topics || []).find((slug: string) => topics[slug])
  return topic ? topics[topic].name : (item.categories || []).find((category: string) => category !== 'Blog') || 'Biohacking'
}
export function filterEpisodes(items: Content[], query: string, topic: string) {
  return items.filter(item => (topic === 'all' || (item.topics || []).includes(topic)) &&
    matchesSearch([item.title, item.description, item.guest, ...(item.topics || [])], query))
}

export const episodeLabel = (item: Content) =>
  item.season ? `Season ${item.season} · Episode ${item.number}` : `Episode ${item.number}`

// A saved Apple link wins only when it points at an episode; a saved show page
// must not hide the exact episode found in Apple's catalog.
function appleEpisodeLink(saved?: string, found?: string): string {
  const savedUrl = saved ? canonicalAppleUrl(saved) : ''
  if (savedUrl.includes('?i=')) return savedUrl
  return found || savedUrl || APPLE_SHOW_URL
}

// Verified corrections for feed entries whose saved or discovered links are not videos.
const VERIFIED_YOUTUBE_LINKS: Record<string, string> = {
  'biohacking-your-genetics-kashif-khan-sheanah-rivers': 'https://www.youtube.com/watch?v=mZi-IZTl5Rg',
  'episode-16-rewriting-your-dna-story-genetic-keys-to-healing-energy-and-longevity': 'https://www.youtube.com/watch?v=6mS9BXcyxFs',
}

export function listenLinks(item: Content): [string, string][] {
  const found = platformLinksFor(item.title)
  const youtubeUrl = VERIFIED_YOUTUBE_LINKS[item.slug] || found.youtubeUrl || savedYouTubeEpisode(item.title, item.youtubeUrl)
  const spotifyUrl = findSpotifyEpisode(item.title, found.spotifyUrl, item.spotifyUrl)
  return [
    ...(youtubeUrl ? [['YouTube', youtubeUrl] as [string, string]] : []),
    ['Apple Podcasts', appleEpisodeLink(item.appleUrl, found.appleUrl)],
    ...(spotifyUrl ? [['Spotify', spotifyUrl] as [string, string]] : []),
  ]
}

export function episodePlaybackUrl(title: string, url?: string): string | undefined {
  if (!url) return undefined
  try {
    const host = new URL(url).hostname
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
      return listenLinks({ title, youtubeUrl: url }).find(([label]) => label === 'YouTube')?.[1]
    }
  } catch { return undefined }
  return url
}
