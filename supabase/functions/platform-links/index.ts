// Resolves exact episode URLs on YouTube, Apple Podcasts and Spotify from public catalogs (no API keys).
export type PlatformLinkSet = {
  youtubeUrl?: string
  appleUrl?: string
  spotifyUrl?: string
}
type PlatformCatalog = Record<string, PlatformLinkSet>
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@BiohackYourWorld'
export const APPLE_SHOW_URL = 'https://podcasts.apple.com/us/podcast/biohack-your-world-podcast/id1780013610'
export const SPOTIFY_SHOW_URL = 'https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM'
export const APPLE_SHOW_ID = '1780013610'
export const SPOTIFY_SHOW_ID = '7xJxT03a1EeKsiLksH6BYM'
export const APPLE_LOOKUP_URL = `https://itunes.apple.com/lookup?id=${APPLE_SHOW_ID}&media=podcast&entity=podcastEpisode&limit=200`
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
export const episodeTitleKey = (title: string) => (title || '')
  .replace(/&/g, ' and ')
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()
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
const TTL = 15 * 60_000
const FETCH_TIMEOUT = 4_500

let cache: { at: number; links: PlatformCatalog } | null = null

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function addLink(target: PlatformCatalog, title: string, platform: keyof PlatformLinkSet, url: string) {
  const key = episodeTitleKey(title)
  if (!key || !url) return
  target[key] = { ...(target[key] ?? {}), [platform]: url }
}

function parseYouTubeLinkCatalog(html: string): PlatformCatalog {
  const catalog: PlatformCatalog = {}
  const match = html.match(/(?:var\s+)?ytInitialData\s*=\s*(\{[\s\S]*?\});<\/script>/)
  if (!match?.[1]) return catalog
  const data = JSON.parse(match[1]) as unknown
  const pending: unknown[] = [data]
  while (pending.length) {
    const node = pending.pop()
    if (Array.isArray(node)) {
      pending.push(...node)
      continue
    }
    if (!isRecord(node)) continue

    const lockup = isRecord(node['lockupViewModel']) ? node['lockupViewModel'] : null
    if (lockup && typeof lockup['contentId'] === 'string' && /^[\w-]{11}$/.test(lockup['contentId'])) {
      const metadata = isRecord(lockup['metadata']) && isRecord(lockup['metadata']['lockupMetadataViewModel'])
        ? lockup['metadata']['lockupMetadataViewModel'] : null
      const titleNode = metadata && isRecord(metadata['title']) ? metadata['title'] : null
      const title = titleNode && typeof titleNode['content'] === 'string' ? titleNode['content'] : ''
      addLink(catalog, title, 'youtubeUrl', `https://www.youtube.com/watch?v=${lockup['contentId']}`)
    }

    // Support YouTube's previous public catalog format as well.
    const video = isRecord(node['videoRenderer']) ? node['videoRenderer'] : null
    if (video && typeof video['videoId'] === 'string' && /^[\w-]{11}$/.test(video['videoId'])) {
      const titleNode = isRecord(video['title']) ? video['title'] : null
      const runs = titleNode && Array.isArray(titleNode['runs']) ? titleNode['runs'] : []
      const runTitle = runs.map((run) => isRecord(run) && typeof run['text'] === 'string' ? run['text'] : '').join('')
      const title = runTitle || (titleNode && typeof titleNode['simpleText'] === 'string' ? titleNode['simpleText'] : '')
      addLink(catalog, title, 'youtubeUrl', `https://www.youtube.com/watch?v=${video['videoId']}`)
    }
    pending.push(...Object.values(node))
  }
  return catalog
}

function parseSpotifyLinkCatalog(html: string): PlatformCatalog {
  const catalog: PlatformCatalog = {}
  const match = html.match(/<script[^>]*id="initialState"[^>]*>([^<]+)<\/script>/)
  if (!match?.[1]) return catalog
  const bytes = Uint8Array.from(atob(match[1].trim()), (char) => char.charCodeAt(0))
  const data = JSON.parse(new TextDecoder().decode(bytes)) as unknown
  if (!isRecord(data) || !isRecord(data['entities']) || !isRecord(data['entities']['items'])) return catalog
  const show = data['entities']['items'][`spotify:show:${SPOTIFY_SHOW_ID}`]
  if (!isRecord(show) || !isRecord(show['pages']) || !Array.isArray(show['pages']['items'])) return catalog
  for (const item of show['pages']['items']) {
    if (!isRecord(item) || !isRecord(item['entity']) || !isRecord(item['entity']['data'])) continue
    const episode = item['entity']['data']
    const title = typeof episode['name'] === 'string' ? episode['name'] : ''
    const uri = typeof episode['uri'] === 'string' ? episode['uri'] : ''
    const id = uri.match(/^spotify:episode:([A-Za-z0-9]{22})$/)?.[1]
    if (id) addLink(catalog, title, 'spotifyUrl', `https://open.spotify.com/episode/${id}`)
  }
  return catalog
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT)
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; BiohackersWorldPodcast/1.0)' },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`catalog ${response.status}`)
    return await response.text()
  } finally {
    clearTimeout(timeout)
  }
}

function mergePlatform(target: PlatformCatalog, source: PlatformCatalog) {
  for (const [key, links] of Object.entries(source)) target[key] = { ...(target[key] ?? {}), ...links }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: corsHeaders })
  if (!cache || Date.now() - cache.at >= TTL) {
    const [apple, youtube, spotify] = await Promise.all([
      fetchText(APPLE_LOOKUP_URL).then(parseAppleLinkCatalog).catch(() => null),
      fetchText(`${YOUTUBE_CHANNEL_URL}/videos`).then(parseYouTubeLinkCatalog).catch(() => null),
      fetchText(SPOTIFY_SHOW_URL).then(parseSpotifyLinkCatalog).catch(() => null),
    ])
    // Keep the last good links if one platform is temporarily unavailable.
    const links: PlatformCatalog = { ...(cache?.links ?? {}) }
    if (apple) mergePlatform(links, apple)
    if (youtube) mergePlatform(links, youtube)
    if (spotify) mergePlatform(links, spotify)
    cache = { at: Date.now(), links }
  }
  return new Response(JSON.stringify({ links: cache.links }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=900' },
  })
})
