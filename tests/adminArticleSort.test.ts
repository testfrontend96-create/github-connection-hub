import { expect, it } from 'bun:test'
import { sortAdminArticles, type ArticleSortValues } from '../src/admin/articleSort'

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