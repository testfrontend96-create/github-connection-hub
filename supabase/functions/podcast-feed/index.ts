import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { XMLParser } from 'npm:fast-xml-parser@4.5.3'
import { findYouTubeEpisode, savedYouTubeEpisode } from '../_shared/youtube.ts'

const FEED_URL = 'https://feeds.simplecast.com/xqbknZ2i'
const CACHE_MS = 5 * 60 * 1000

type FeedEpisode = Record<string, unknown>
type CacheEntry = {
  at: number
  fetchedAt: string
  etag: string
  lastModified: string
  episodes: FeedEpisode[]
}

let cache: CacheEntry | null = null

const text = (value: any): string => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return String(value['#text'] ?? '')
  return String(value)
}

const httpsUrl = (value: string): string => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

const decodeHtml = (value: string): string => {
  const entities: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’',
    ldquo: '“', rdquo: '”', eacute: 'é', egrave: 'è', agrave: 'à',
  }
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x'
      const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    return entities[entity.toLowerCase()] ?? match
  })
}

const htmlToText = (html: string): string => decodeHtml(html
  .replace(/<\/(?:p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
  .replace(/<br\s*\/?\s*>/gi, '\n')
  .replace(/<li(?:\s[^>]*)?>/gi, '• ')
  .replace(/<[^>]+>/g, ''))
  .replace(/[^\S\n]+/g, ' ')
  .replace(/ *\n */g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim()
  .slice(0, 20000)

const duration = (value: string): string => {
  let seconds = 0
  if (/^\d+(?::\d{1,2}){1,2}$/.test(value)) {
    const parts = value.split(':').map(Number)
    seconds = parts.reduce((total, part) => total * 60 + part, 0)
  } else if (/^\d+$/.test(value)) seconds = Number(value)
  return seconds > 0 ? `${Math.max(1, Math.round(seconds / 60))} min` : ''
}

const slugify = (value: string): string => value
  .normalize('NFKD')
  .toLowerCase()
  .replace(/[^\w\s-]/g, '')
  .trim()
  .replace(/[\s_]+/g, '-')
  .replace(/-+/g, '-')
  .slice(0, 120)
  .replace(/-$/, '')

function parseFeed(xml: string): FeedEpisode[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    parseTagValue: false,
    parseAttributeValue: false,
    isArray: (_name, path) => path === 'rss.channel.item',
  })
  const items = parser.parse(xml)?.rss?.channel?.item
  if (!Array.isArray(items)) throw new Error('Simplecast returned an invalid feed')

  return items.flatMap((item: any) => {
    const title = text(item.title).trim().slice(0, 300)
    if (!title) return []
    const published = new Date(text(item.pubDate))
    const link = httpsUrl(text(item.link).trim())
    const thumbnail = httpsUrl(text(item['media:thumbnail']?.['@_url']).trim())
    const cover = httpsUrl(text(item['itunes:image']?.['@_href']).trim())
    const audio = httpsUrl(text(item.enclosure?.['@_url']).trim())
    const episodeNumber = Number.parseInt(text(item['itunes:episode']), 10)
    const seasonNumber = Number.parseInt(text(item['itunes:season']), 10)
    const description = htmlToText(text(item['content:encoded'] || item.description || item['itunes:summary']))

    return [{
      guid: text(item.guid).trim(),
      slug: slugify(title),
      title,
      number: Number.isFinite(episodeNumber) ? episodeNumber : undefined,
      season: Number.isFinite(seasonNumber) ? seasonNumber : undefined,
      guest: text(item['itunes:author']).trim().slice(0, 300),
      guestTitle: 'Podcast guest',
      date: Number.isNaN(published.getTime()) ? '' : published.toISOString().slice(0, 10),
      duration: duration(text(item['itunes:duration']).trim()),
      image: thumbnail || cover,
      audio,
      listenUrl: link,
      youtubeUrl: findYouTubeEpisode(title) || savedYouTubeEpisode(title, link),
      answers: 'What does this episode cover?',
      description,
      topics: [],
      entities: [],
      takeaways: [],
    }]
  })
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    ...corsHeaders,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff',
  },
})

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405)

  try {
    if (!cache || Date.now() - cache.at >= CACHE_MS) {
      const headers = new Headers({ 'User-Agent': 'BiohackingHub/1.0 (+https://biohacking-hub.lovable.app)' })
      if (cache?.etag) headers.set('If-None-Match', cache.etag)
      if (cache?.lastModified) headers.set('If-Modified-Since', cache.lastModified)
      const response = await fetch(FEED_URL, { headers, signal: AbortSignal.timeout(7000) })

      if (response.status === 304 && cache) {
        await response.body?.cancel()
        cache.at = Date.now()
      } else {
        if (!response.ok) {
          await response.body?.cancel()
          throw new Error(`Simplecast returned ${response.status}`)
        }
        const xml = await response.text()
        const episodes = parseFeed(xml)
        cache = {
          at: Date.now(),
          fetchedAt: new Date().toISOString(),
          etag: response.headers.get('etag') || '',
          lastModified: response.headers.get('last-modified') || '',
          episodes,
        }
      }
    }

    return json({
      episodes: cache.episodes,
      count: cache.episodes.length,
      fetchedAt: cache.fetchedAt,
      source: 'Simplecast',
      stale: false,
    })
  } catch (error) {
    console.error('Podcast feed refresh failed:', error instanceof Error ? error.message : error)
    if (cache) {
      return json({
        episodes: cache.episodes,
        count: cache.episodes.length,
        fetchedAt: cache.fetchedAt,
        source: 'Simplecast',
        stale: true,
      })
    }
    return json({ error: 'The podcast feed is temporarily unavailable' }, 502)
  }
})
