import { expect, it } from 'bun:test'
import { adminSortOptions, sortAdminArticles, type ArticleSortValues } from '../src/admin/articleSort'

const rows: ArticleSortValues[] = [
  { slug: 'b', title: 'Beta', author: 'Zoe', topic: 'Sleep', publishDate: '2026-12-01', updatedDate: '2026-12-18' },
  { slug: 'a', title: 'Alpha', author: 'Amy', topic: 'Mind', publishDate: '2026-12-17', updatedDate: '2026-12-16' },
  { slug: 'c', title: 'Gamma' },
]
it('sorts by author alphabetically, missing authors last', () => {
  expect(sortAdminArticles(rows, 'author', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})
it('sorts by publish date newest first, undated articles last', () => {
  expect(sortAdminArticles(rows, 'publishDate', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})
it('sorts titles alphabetically', () => {
  expect(sortAdminArticles(rows, 'title', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})
it('sorts topics alphabetically, unassigned articles last', () => {
  expect(sortAdminArticles(rows, 'topic', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})
it('sorts by updated date newest first, unchanged articles last', () => {
  expect(sortAdminArticles(rows, 'updatedDate', x => x).map(x => x.slug)).toEqual(['b', 'a', 'c'])
})
it('sorts views numerically highest first, treating missing counts as zero', () => {
  const viewed = [
    { slug: 'a', title: 'Alpha', views: 2 },
    { slug: 'b', title: 'Beta', views: 100 },
    { slug: 'c', title: 'Gamma', views: 16 },
    { slug: 'd', title: 'Delta' },
    { slug: 'e', title: 'Epsilon', views: 0 },
  ]
  expect(sortAdminArticles(viewed, 'views', x => x).map(x => x.slug)).toEqual(['b', 'c', 'a', 'd', 'e'])
})
it('breaks equal view counts by title then slug without changing the original list', () => {
  const viewed = [{ slug: 'c', title: 'Beta', views: 16 }, { slug: 'b', title: 'Alpha', views: 16 }, { slug: 'a', title: 'Alpha', views: 16 }]
  expect(sortAdminArticles(viewed, 'views', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
  expect(viewed.map(x => x.slug)).toEqual(['c', 'b', 'a'])
})
it('offers appropriate fields for each list, without inventing authors or publication dates', () => {
  expect(adminSortOptions('article', true).map(x => x[0])).toEqual(['author', 'publishDate', 'title', 'topic', 'updatedDate', 'views'])
  expect(adminSortOptions('episode', true).map(x => x[0])).toEqual(['publishDate', 'title', 'topic', 'guest', 'updatedDate', 'views'])
  expect(adminSortOptions('entity', true).map(x => x[0])).toEqual(['title', 'topic', 'category', 'updatedDate', 'views'])
  expect(adminSortOptions('biohacker', true).map(x => x[0])).toEqual(['title', 'topic', 'category', 'updatedDate', 'views'])
  expect(adminSortOptions('report', true).map(x => x[0])).toEqual(['publishDate', 'title', 'topic', 'category', 'updatedDate'])
  expect(adminSortOptions('topic', true).map(x => x[0])).toEqual(['title', 'updatedDate', 'views'])
  expect(adminSortOptions('faq', true).map(x => x[0])).toEqual(['title', 'updatedDate'])
  expect(adminSortOptions('social', true).map(x => x[0])).toEqual(['title', 'updatedDate'])
})
it('keeps views sorting Admin-only for both Blog and Podcast', () => {
  for (const kind of ['article', 'episode']) expect(adminSortOptions(kind, false).some(x => x[0] === 'views')).toBe(false)
})
it('offers views sorting to Admins for every list whose items have their own page', () => {
  for (const kind of ['entity', 'biohacker', 'topic', 'problem']) {
    expect(adminSortOptions(kind, true).some(x => x[0] === 'views')).toBe(true)
    expect(adminSortOptions(kind, false).some(x => x[0] === 'views')).toBe(false)
  }
  for (const kind of ['howto', 'faq', 'report', 'social']) expect(adminSortOptions(kind, true).some(x => x[0] === 'views')).toBe(false)
})
it('sorts podcast guests alphabetically with missing guests last', () => {
  const episodes = [{slug:'b',guest:'Zoe'}, {slug:'c'}, {slug:'a',guest:'Amy'}]
  expect(sortAdminArticles(episodes, 'guest', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})
it('sorts list-specific types, formats and roles alphabetically', () => {
  const entries = [{slug:'b',category:'Protocol'}, {slug:'a',category:'Biomarker'}, {slug:'c'}]
  expect(sortAdminArticles(entries, 'category', x => x).map(x => x.slug)).toEqual(['a', 'b', 'c'])
})