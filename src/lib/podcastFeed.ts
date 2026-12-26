import { keyOf } from './overrides'

type Episode = Record<string, any>

const titleKey = (title: string) => (title || '')
  .normalize('NFKD')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

/**
 * Adds every RSS episode while retaining curated descriptions, topic links and
 * stable URLs. Artwork, audio and publishing facts always follow the live feed.
 */
export function mergeEpisodeFeed(curated: Episode[], live: Episode[]): Episode[] {
  const byTitle = new Map(curated.map((episode) => [titleKey(episode['title']), episode]))
  const matched = new Set<Episode>()
  const usedSlugs = new Set(curated.map((episode) => episode['slug']))
  const additions: Episode[] = []

  const merged = curated.map((episode) => {
    const fresh = live.find((candidate) => titleKey(candidate['title']) === titleKey(episode['title']))
    if (!fresh) return episode
    matched.add(fresh)
    return {
      ...fresh,
      ...episode,
      slug: episode['slug'],
      guid: fresh['guid'],
      date: fresh['date'] || episode['date'],
      image: fresh['image'] || episode['image'],
      audio: fresh['audio'] || episode['audio'],
      duration: fresh['duration'] || episode['duration'],
      number: fresh['number'] ?? episode['number'],
      season: fresh['season'] ?? episode['season'],
      guest: fresh['guest'] || episode['guest'],
    }
  })

  for (const episode of live) {
    if (matched.has(episode) || byTitle.has(titleKey(episode['title']))) continue
    let slug = episode['slug'] || keyOf(episode['title'])
    if (!slug) slug = `episode-${String(episode['guid'] || Date.now()).slice(0, 8)}`
    if (usedSlugs.has(slug)) slug = `${slug}-${String(episode['guid'] || additions.length + 1).slice(0, 8)}`
    usedSlugs.add(slug)
    additions.push({ topics: [], entities: [], takeaways: [], ...episode, slug })
  }

  return [...merged, ...additions]
}
