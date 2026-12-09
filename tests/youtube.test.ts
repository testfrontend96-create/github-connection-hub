import { describe, expect, it } from 'bun:test'
import { findYouTubeEpisode, loadYouTubeVideos, savedYouTubeEpisode, youtubeCatalog, youtubeTitleKey, youtubeVideoUrl } from '../supabase/functions/_shared/youtube'
import { episodePlaybackUrl, listenLinks } from '../src/lib/browsing'

describe('exact YouTube episodes', () => {
  it('uses the same exact destination in the player, including restored tracks', () => {
    expect(episodePlaybackUrl('Biohacking Your Genetics: Kashif Khan & Sheanah Rivers', 'https://www.youtube.com/playlist?list=abc')).toBe('https://www.youtube.com/watch?v=mZi-IZTl5Rg')
    expect(episodePlaybackUrl('Unmatched episode', 'https://www.youtube.com/@BiohackYourWorld')).toBeUndefined()
    expect(episodePlaybackUrl('A podcast episode', 'https://example.com/episode')).toBe('https://example.com/episode')
  })
  it('always shows the YouTube button, opening the channel until the exact video is confirmed', () => {
    const channel = 'https://www.youtube.com/@BiohackYourWorld'
    expect(listenLinks({title: 'Unmatched episode'}).find(([label]) => label === 'YouTube')?.[1]).toBe(channel)
    expect(listenLinks({title: 'Unmatched episode', youtubeUrl: 'https://www.youtube.com/playlist?list=abc'}).find(([label]) => label === 'YouTube')?.[1]).toBe(channel)
  })
  it('opens the exact videos for the December 7 and November 30 episodes', () => {
    expect(listenLinks({title: 'How Top Athletes and CEOs Hack Energy With Mitochondrial Peptides'})[0]).toEqual(['YouTube', 'https://www.youtube.com/watch?v=kZO0E_szURY'])
    expect(listenLinks({title: 'Stress Makes You Fat: How Cortisol Stores Belly Fat - Toxic Relationships Are Destroying Your Health'})[0]).toEqual(['YouTube', 'https://www.youtube.com/watch?v=KpLIwgHphWY'])
  })
  it('quarantines an unresolved saved pair while allowing a later explicit correction', () => {
    const title = 'Why Your Brain Shrinks At Night (And How To Fix It) | Dr. Patrick Porter'
    expect(savedYouTubeEpisode(title, 'https://www.youtube.com/watch?v=KAcH2fLXRyE')).toBeUndefined()
    expect(savedYouTubeEpisode(title, 'https://www.youtube.com/watch?v=mZi-IZTl5Rg')).toBe('https://www.youtube.com/watch?v=mZi-IZTl5Rg')
  })
  it('matches Episode #16 without confusing its number with the video title', () => {
    expect(findYouTubeEpisode('Episode #16: Rewriting Your DNA Story: Genetic Keys to Healing, Energy, and Longevity')).toBe('https://www.youtube.com/watch?v=6mS9BXcyxFs')
  })
  it('retains the verified genetics episode', () => {
    expect(findYouTubeEpisode('Biohacking Your Genetics: Kashif Khan & Sheanah Rivers')).toBe('https://www.youtube.com/watch?v=mZi-IZTl5Rg')
  })
  it('rejects channels, playlists, malformed IDs and lookalike domains', () => {
    for (const url of ['https://www.youtube.com/@BiohackYourWorld', 'https://www.youtube.com/playlist?list=abc', 'https://www.youtube.com/watch?v=bad', 'https://youtube.com.evil.test/watch?v=mZi-IZTl5Rg']) expect(youtubeVideoUrl(url)).toBeUndefined()
    expect(youtubeVideoUrl('https://youtu.be/mZi-IZTl5Rg?feature=share')).toBe('https://www.youtube.com/watch?v=mZi-IZTl5Rg')
  })
  it('does not guess a similar topic with different guests', () => {
    expect(findYouTubeEpisode('What If You’re Doing Everything Right But Your Body Disagrees? Kim Ressler & Anna Marie Frank')).toBeUndefined()
  })
  it('prefers the full episode over a matching short clip', () => {
    const key = youtubeTitleKey('Same episode')
    expect(youtubeCatalog([{ id: 'mZi-IZTl5Rg', title: 'Same episode', duration: 30 }, { id: '6mS9BXcyxFs', title: 'Same episode', duration: 1200 }])[key]).toBe('https://www.youtube.com/watch?v=6mS9BXcyxFs')
  })
  it('follows continuations to discover older and newly published videos', async () => {
    const calls: string[] = []
    const mock = (async (url: string | URL | Request) => {
      calls.push(String(url))
      if (calls.length === 1) return new Response('var ytInitialData = {"videoRenderer":{"videoId":"mZi-IZTl5Rg","title":{"simpleText":"New episode"}},"continuationItemRenderer":{"continuationEndpoint":{"continuationCommand":{"token":"page2"}}}}; ytcfg.set({"INNERTUBE_CONTEXT":{"client":{"clientName":"WEB","clientVersion":"test"}}});')
      return new Response(JSON.stringify({ videoRenderer: { videoId: '6mS9BXcyxFs', title: { simpleText: 'Older episode' } } }))
    }) as typeof fetch
    expect((await loadYouTubeVideos(mock)).map(v => v.id)).toEqual(['mZi-IZTl5Rg', '6mS9BXcyxFs'])
    expect(calls.length).toBe(2)
  })
})