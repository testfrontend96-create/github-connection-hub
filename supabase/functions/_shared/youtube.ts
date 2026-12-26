import snapshot from './youtube-catalog.json' with { type: 'json' }
import unverified from './youtube-unverified.json' with { type: 'json' }

export type YouTubeVideo = { id: string; title: string; duration?: number }
export const youtubeTitleKey = (title: string) => (title || '')
  .replace(/^\s*(?:season\s*\d+\s*[:·|–-]\s*)?(?:episode|ep)\.?\s*#?\s*\d+\s*[:·|–-]?\s*/i, '')
  .replace(/&/g, ' and ')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function youtubeVideoUrl(value?: string): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return undefined
    const host = url.hostname.toLowerCase()
    const id = host === 'youtu.be' ? url.pathname.slice(1)
      : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)
        ? url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})\/?$/)?.[1]
        : undefined
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : undefined
  } catch { return undefined }
}

export function youtubeCatalog(videos: YouTubeVideo[]): Record<string, string> {
  const chosen = new Map<string, YouTubeVideo>()
  for (const video of videos) {
    const key = youtubeTitleKey(video.title)
    if (!key || !/^[\w-]{11}$/.test(video.id)) continue
    const previous = chosen.get(key)
    // Prefer the full-length upload over a shorter clip with the same title.
    if (!previous || (video.duration || 0) > (previous.duration || 0)) chosen.set(key, video)
  }
  return Object.fromEntries([...chosen].map(([key, video]) => [key, `https://www.youtube.com/watch?v=${video.id}`]))
}

export const savedYouTubeCatalog = youtubeCatalog(snapshot.videos)
for (const alias of snapshot.aliases) savedYouTubeCatalog[youtubeTitleKey(alias.title)] = `https://www.youtube.com/watch?v=${alias.id}`

export function findYouTubeEpisode(title: string, live: Record<string, string> = {}): string | undefined {
  const key = youtubeTitleKey(title)
  return youtubeVideoUrl(live[key]) || savedYouTubeCatalog[key]
}

const unverifiedLinks = Object.fromEntries(Object.entries(unverified).map(([title, id]) => [youtubeTitleKey(title), id]))
export function savedYouTubeEpisode(title: string, value?: string): string | undefined {
  const url = youtubeVideoUrl(value)
  // Quarantine only the audited unresolved pair, not later admin corrections.
  return url && url !== `https://www.youtube.com/watch?v=${unverifiedLinks[youtubeTitleKey(title)]}` ? url : undefined
}

const isRecord = (value: unknown): value is Record<string, any> => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (node: any): string => typeof node?.simpleText === 'string' ? node.simpleText
  : typeof node?.content === 'string' ? node.content : (node?.runs || []).map((run: any) => run.text || '').join('')

export function parseYouTubePage(data: unknown): { videos: YouTubeVideo[]; continuation?: string | undefined } {
  const videos: YouTubeVideo[] = []
  let continuation: string | undefined
  const pending: unknown[] = [data]
  while (pending.length) {
    const node = pending.pop()
    if (Array.isArray(node)) { pending.push(...node); continue }
    if (!isRecord(node)) continue
    const video = node['videoRenderer'] || node['gridVideoRenderer'] || node['playlistVideoRenderer']
    if (video?.videoId) {
      const parts = text(video.lengthText).split(':').map(Number)
      videos.push({ id: video.videoId, title: text(video.title), duration: parts.reduce((seconds, part) => seconds * 60 + part, 0) })
    }
    const lockup = node['lockupViewModel']
    if (lockup?.contentId && /^[\w-]{11}$/.test(lockup.contentId)) {
      videos.push({ id: lockup.contentId, title: text(lockup.metadata?.lockupMetadataViewModel?.title) })
    }
    const token = node['continuationItemRenderer']?.continuationEndpoint?.continuationCommand?.token
    if (typeof token === 'string') continuation = token
    pending.push(...Object.values(node))
  }
  return { videos, continuation }
}

/** Follow every channel continuation; no first-page-only catalog or fuzzy guesses. */
export async function loadYouTubeVideos(fetcher: typeof fetch = fetch): Promise<YouTubeVideo[]> {
  const started = Date.now()
  const request = async (url: string, init?: RequestInit) => {
    const response = await fetcher(url, { ...init, signal: AbortSignal.timeout(4500) })
    if (!response.ok) throw new Error(`YouTube catalog ${response.status}`)
    return response
  }
  const html = await (await request(`${snapshot.channel}/videos`)).text()
  const initial = html.match(/(?:var\s+)?ytInitialData\s*=\s*(\{[\s\S]*?\});/)
  const config = html.match(/ytcfg\.set\((\{[\s\S]*?\})\);/)
  if (!initial?.[1] || !config?.[1]) throw new Error('YouTube catalog unavailable')
  const cfg = JSON.parse(config[1])
  let page = parseYouTubePage(JSON.parse(initial[1]))
  const videos = [...page.videos]
  const seen = new Set<string>()
  while (page.continuation) {
    if (seen.has(page.continuation) || Date.now() - started > 20000) throw new Error('YouTube catalog incomplete')
    seen.add(page.continuation)
    const response = await request('https://www.youtube.com/youtubei/v1/browse', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: cfg.INNERTUBE_CONTEXT, continuation: page.continuation }),
    })
    page = parseYouTubePage(await response.json())
    videos.push(...page.videos)
  }
  if (!videos.length) throw new Error('Empty YouTube catalog')
  return [...new Map(videos.map((video) => [video.id, video])).values()]
}