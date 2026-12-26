import { findYouTubeEpisode, youtubeTitleKey } from '../../supabase/functions/_shared/youtube'
// Exact episode links discovered from the public platform catalogs.
export type PlatformLinkSet = {
  youtubeUrl?: string | undefined
  appleUrl?: string | undefined
  spotifyUrl?: string | undefined
}

export type PlatformCatalog = Record<string, PlatformLinkSet>

export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@BiohackYourWorld'
export const APPLE_SHOW_URL = 'https://podcasts.apple.com/us/podcast/biohack-your-world-podcast/id1780013610'
export const SPOTIFY_SHOW_URL = 'https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM'
export const APPLE_SHOW_ID = '1780013610'
export const SPOTIFY_SHOW_ID = '7xJxT03a1EeKsiLksH6BYM'
export const APPLE_LOOKUP_URL = `https://itunes.apple.com/lookup?id=${APPLE_SHOW_ID}&media=podcast&entity=podcastEpisode&limit=200`

// Apple episode links use Apple's own episode page address
// (/podcast/<episode-slug>/id<show>?i=<episode>), with tracking parameters removed;
// the show page is kept when the link carries no episode ID.
export function canonicalAppleUrl(url: string): string {
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== 'podcasts.apple.com' && parsed.hostname !== 'embed.podcasts.apple.com') return url
    const episodeId = parsed.searchParams.get('i')
    if (!episodeId || !/^\d{6,}$/.test(episodeId)) return url
    if (!/^\/[a-z]{2}\/podcast\/[^/]+\/id\d+\/?$/.test(parsed.pathname)) return url
    return `https://podcasts.apple.com${parsed.pathname.replace(/\/$/, '')}?i=${episodeId}`
  } catch {
    return url
  }
}

// Only exact normalized title matches are used; fuzzy matches could open the wrong episode.
export const episodeTitleKey = (title: string) => (title || '')
  .replace(/&/g, ' and ')
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

// Parses Apple's public episode lookup; used by the server and, as a backup, by the
// visitor's browser when the server could not reach Apple.
export function parseAppleLinkCatalog(json: string): PlatformCatalog {
  const catalog: PlatformCatalog = {}
  const data = JSON.parse(json) as { results?: unknown }
  if (!Array.isArray(data.results)) return catalog
  for (const value of data.results) {
    if (typeof value !== 'object' || value === null) continue
    const title = typeof (value as Record<string, unknown>)['trackName'] === 'string' ? String((value as Record<string, unknown>)['trackName']) : ''
    const url = typeof (value as Record<string, unknown>)['trackViewUrl'] === 'string' ? String((value as Record<string, unknown>)['trackViewUrl']) : ''
    try {
      const episodeUrl = new URL(url)
      if (episodeUrl.hostname !== 'podcasts.apple.com' || !episodeUrl.searchParams.has('i')) continue
      // Emit Apple's episode page URL (episode slug + ?i=<episode id>) without tracking.
      const key = episodeTitleKey(title)
      if (key) catalog[key] = { ...(catalog[key] ?? {}), appleUrl: canonicalAppleUrl(episodeUrl.toString()) }
    } catch {
      // Ignore malformed provider URLs and leave this platform on its show fallback.
    }
  }
  return catalog
}

// Fills in Apple episode links the server could not provide, keeping the server's links.
export function withBrowserAppleLinks(server: PlatformCatalog, apple: PlatformCatalog): PlatformCatalog {
  const merged: PlatformCatalog = { ...server }
  for (const [key, links] of Object.entries(apple)) {
    if (links.appleUrl && !merged[key]?.appleUrl) merged[key] = { ...(merged[key] ?? {}), appleUrl: links.appleUrl }
  }
  return merged
}

let catalog: PlatformCatalog = {}
let version = 0
const listeners = new Set<() => void>()

export function setPlatformLinkCatalog(next: PlatformCatalog) {
  catalog = next || {}
  version += 1
  listeners.forEach((listener) => listener())
}
// Lets open pages redraw their "Listen on" links when a background refresh lands.
export const platformLinksVersion = () => version
export function subscribePlatformLinks(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function platformLinksFor(title: string): PlatformLinkSet {
  const links = catalog[episodeTitleKey(title)] ?? {}
  const live = catalog[youtubeTitleKey(title)]?.youtubeUrl || links.youtubeUrl
  const youtubeUrl = findYouTubeEpisode(title, live ? { [youtubeTitleKey(title)]: live } : {})
  return { ...links, youtubeUrl }
}
