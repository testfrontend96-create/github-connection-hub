import { describe, expect, it } from 'bun:test'
import { findSpotifyEpisode, parseSpotifyLinkCatalog, savedSpotifyCatalog, spotifyEpisodeUrl, spotifyTitleKey } from '../supabase/functions/_shared/spotify'
import { listenLinks } from '../src/lib/browsing'
import { setPlatformLinkCatalog } from '../src/lib/platformCatalog'
import episodes from '../src/data/episodes.json'

const geneticsUrl = 'https://open.spotify.com/episode/7K9AWYcRzk39B9DqRGvFPC'
describe('exact Spotify episode destinations', () => {
  it('opens the supplied genetics episode despite a saved show link', () => {
    expect(listenLinks({ slug: 'biohacking-your-genetics-kashif-khan-sheanah-rivers', title: 'Biohacking Your Genetics: Kashif Khan & Sheanah Rivers', spotifyUrl: 'https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM' }).find(([name]) => name === 'Spotify')?.[1]).toBe(geneticsUrl)
  })
  it('retains all 134 audited destinations, including every bundled episode', () => {
    expect(Object.keys(savedSpotifyCatalog)).toHaveLength(134)
    for (const episode of episodes) expect(findSpotifyEpisode(episode.title)).toMatch(/^https:\/\/open\.spotify\.com\/episode\/[A-Za-z0-9]{22}$/)
  })
  it('lets a live exact match win over a saved show page for a new episode', () => {
    setPlatformLinkCatalog({ [spotifyTitleKey('New episode')]: { spotifyUrl: geneticsUrl } })
    try {
      expect(listenLinks({ title: 'New episode', spotifyUrl: 'https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM' }).find(([name]) => name === 'Spotify')?.[1]).toBe(geneticsUrl)
    } finally { setPlatformLinkCatalog({}) }
  })
  it('omits an unresolved Spotify button rather than opening the show', () => {
    expect(listenLinks({ title: 'Unmatched episode', spotifyUrl: 'https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM' }).some(([name]) => name === 'Spotify')).toBe(false)
  })
  it('rejects show links and lookalike domains, and removes tracking', () => {
    for (const url of ['https://open.spotify.com/show/7xJxT03a1EeKsiLksH6BYM', 'https://open.spotify.com.evil.test/episode/7K9AWYcRzk39B9DqRGvFPC', 'https://open.spotify.com/episode/bad']) expect(spotifyEpisodeUrl(url)).toBeUndefined()
    expect(spotifyEpisodeUrl(`${geneticsUrl}?si=tracking`)).toBe(geneticsUrl)
  })
  it('adds newly published public catalog entries without discarding older saved links', () => {
    const data = { entities: { items: { 'spotify:show:7xJxT03a1EeKsiLksH6BYM': { pages: { items: [{ entity: { data: { name: 'New episode', uri: 'spotify:episode:7K9AWYcRzk39B9DqRGvFPC' } } }] } } } } }
    const html = `<script id="initialState">${btoa(JSON.stringify(data))}</script>`
    expect(parseSpotifyLinkCatalog(html)['new episode']?.spotifyUrl).toBe(geneticsUrl)
    expect(findSpotifyEpisode('Biohacking Your Genetics: Kashif Khan & Sheanah Rivers')).toBe(geneticsUrl)
  })
})