import snapshot from './spotify-catalog.json' with { type: 'json' }

export const spotifyTitleKey = (title: string) => (title || '')
  .replace(/&/g, ' and ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function spotifyEpisodeUrl(value?: string): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    const id = url.pathname.match(/^\/episode\/([A-Za-z0-9]{22})\/?$/)?.[1]
    return url.protocol === 'https:' && url.hostname === 'open.spotify.com' && id
      ? `https://open.spotify.com/episode/${id}` : undefined
  } catch { return undefined }
}

export const savedSpotifyCatalog: Record<string, string> = Object.fromEntries(
  snapshot.episodes.map(({ title, url }) => [spotifyTitleKey(title), url]),
)

export function findSpotifyEpisode(title: string, live?: string, saved?: string): string | undefined {
  // A confirmed catalog match wins over legacy content links (often show pages).
  return spotifyEpisodeUrl(live) || savedSpotifyCatalog[spotifyTitleKey(title)] || spotifyEpisodeUrl(saved)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseSpotifyLinkCatalog(html: string): Record<string, { spotifyUrl: string }> {
  const catalog: Record<string, { spotifyUrl: string }> = {}
  const match = html.match(/<script[^>]*id="initialState"[^>]*>([^<]+)<\/script>/)
  if (!match?.[1]) return catalog
  const bytes = Uint8Array.from(atob(match[1].trim()), char => char.charCodeAt(0))
  const data: unknown = JSON.parse(new TextDecoder().decode(bytes))
  if (!isRecord(data) || !isRecord(data['entities']) || !isRecord(data['entities']['items'])) return catalog
  const show = data['entities']['items'][`spotify:show:${snapshot.showId}`]
  if (!isRecord(show) || !isRecord(show['pages']) || !Array.isArray(show['pages']['items'])) return catalog
  for (const item of show['pages']['items']) {
    if (!isRecord(item) || !isRecord(item['entity']) || !isRecord(item['entity']['data'])) continue
    const episode = item['entity']['data']
    const key = typeof episode['name'] === 'string' ? spotifyTitleKey(episode['name']) : ''
    const id = typeof episode['uri'] === 'string' ? episode['uri'].match(/^spotify:episode:([A-Za-z0-9]{22})$/)?.[1] : undefined
    const url = id ? spotifyEpisodeUrl(`https://open.spotify.com/episode/${id}`) : undefined
    if (key && url) catalog[key] = { spotifyUrl: url }
  }
  return catalog
}