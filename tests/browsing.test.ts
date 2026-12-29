import { describe, it, expect } from 'bun:test'
import { BLOG_INITIAL_ARTICLE_COUNT, moreBlogArticles, filterArticles, filterKnowledge, guideUrl, knowledgeEntryKey } from '../src/lib/browsing'
import { KIND_LABEL } from '../src/lib/data'
import { searchRoute } from '../src/lib/searchRoute'

describe('content browsing', () => {
  it('keeps same-slug topics and knowledge entries distinct as search narrows', () => {
    const items = [
      { slug: 'meditation', type: 'topic', name: 'Meditation', summary: '' },
      { slug: 'meditation', type: 'protocol', name: 'Meditation', summary: '' },
      { slug: 'epigenetics', type: 'concept', name: 'Epigenetics', summary: '' },
    ]
    expect(new Set(items.map(knowledgeEntryKey)).size).toBe(3)
    for (const q of ['ep', 'epi', 'epig', 'epigenetics']) {
      expect(filterKnowledge(items, q, 'all', 'all').map(knowledgeEntryKey)).toEqual(['concept:epigenetics'])
    }
    expect(filterKnowledge(items, 'zzzznoresults', 'all', 'all')).toEqual([])
    expect(filterKnowledge(items, '', 'all', 'all')).toEqual(items)
  })
  it('initially shows five three-column rows of Blog articles', () => {
    expect(BLOG_INITIAL_ARTICLE_COUNT).toBe(15)
  })
  it('loads fifteen additional articles (five three-column rows) per click', () => {
    expect(moreBlogArticles(15)).toBe(30)
    expect(moreBlogArticles(30)).toBe(45)
  })
  it('filters Blog articles by Hub topic combined with search, ignoring old Blog categories', () => {
    const items = [{title: 'Sleep study', excerpt: '', topics: ['sleep']}, {title: 'Sleep and diet', excerpt: '', topics: ['nutrition'], categories: ['Sleep']}]
    expect(filterArticles(items, 'sleep', 'sleep')).toEqual([items[0]])
    expect(filterArticles(items, 'diet', 'sleep')).toEqual([])
    expect(filterArticles(items, '', 'all')).toEqual(items)
  })
  it('includes How To as a Knowledge Base type', () => {
    const items = [{name: 'How to read HRV', summary: '', type: 'howto', topics: ['longevity']}, {name: 'HRV', summary: '', type: 'biomarker', topics: ['longevity']}]
    expect(filterKnowledge(items, 'hrv', 'howto', 'longevity')).toEqual([items[0]])
  })
  it('routes guide links to Knowledge Base rather than a dedicated page', () => {
    expect(guideUrl('how-to-find-your-zone-2')).toBe('/knowledge-base?type=howto#how-to-find-your-zone-2')
  })
  it('renames Molecule to Supplements without changing saved entry types', () => {
    expect(KIND_LABEL.molecule).toBe('Supplement')
    expect(searchRoute('supplements')).toBe('/knowledge-base?type=molecule')
    expect(searchRoute('molecule')).toBe('/knowledge-base?type=molecule')
  })
  it('does not send queries to the retired standalone Search page', () => {
    expect(searchRoute('zzzzzz-no-match-928374')).toBeNull()
  })
  it('supports Compounds as a separate Knowledge Base category', () => {
    const items = [{name: 'Example compound', summary: '', type: 'compound', topics: []}, {name: 'Example supplement', summary: '', type: 'molecule', topics: []}]
    expect(KIND_LABEL.compound).toBe('Compound')
    expect(filterKnowledge(items, '', 'compound', 'all')).toEqual([items[0]])
    expect(searchRoute('compounds')).toBe('/knowledge-base?type=compound')
  })
})
import { filterEpisodes, episodeLabel, listenLinks } from '../src/lib/browsing'
describe('podcast browsing', () => {
  it('opens the DNA story episode video instead of the YouTube channel', () => {
    const links = listenLinks({
      slug: 'episode-16-rewriting-your-dna-story-genetic-keys-to-healing-energy-and-longevity',
      title: 'Episode 16: Rewriting Your DNA Story: Genetic Keys to Healing, Energy, and Longevity',
      youtubeUrl: 'https://www.youtube.com/@BiohackYourWorld',
    })
    expect(links.find(([label]) => label === 'YouTube')?.[1]).toBe('https://www.youtube.com/watch?v=6mS9BXcyxFs')
  })
  it('opens the genetics episode video instead of its saved playlist', () => {
    const links = listenLinks({
      slug: 'biohacking-your-genetics-kashif-khan-sheanah-rivers',
      title: 'Biohacking Your Genetics',
      youtubeUrl: 'https://www.youtube.com/playlist?list=PLw3yOvd3EeZgtmG921AmlQ7gQz2fM9o0-',
    })
    expect(links.find(([label]) => label === 'YouTube')?.[1]).toBe('https://www.youtube.com/watch?v=mZi-IZTl5Rg')
  })
  it('combines topic and search filters', () => {
    const items = [{title: 'Sleep talk', description: '', topics: ['sleep']}, {title: 'Sleep and food', description: '', topics: ['nutrition']}]
    expect(filterEpisodes(items, 'sleep', 'sleep')).toEqual([items[0]])
  })
  it('labels episodes with their season', () => {
    expect(episodeLabel({season: 7, number: 3})).toBe('Season 7 · Episode 3')
  })
})
