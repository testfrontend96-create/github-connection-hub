import { expect, it } from 'bun:test'
import { changeBlogQuery, changeBlogTopic } from '../src/lib/blogFilters'
import { filterArticles } from '../src/lib/browsing'

const items = [
  { title: 'Sleep study', excerpt: '', topics: ['sleep'] },
  { title: 'Nutrition study', excerpt: '', topics: ['nutrition'] },
]

it('typing a search switches from topic filtering to search results', () => {
  const next = changeBlogQuery({ query: '', topic: 'sleep' }, 'Nutrition')
  expect(next).toEqual({ query: 'Nutrition', topic: 'all' })
  expect(filterArticles(items, next.query, next.topic)).toEqual([items[1]])
})

it('clicking another chip exits search and displays that topic', () => {
  const next = changeBlogTopic('sleep')
  expect(next).toEqual({ query: '', topic: 'sleep' })
  expect(filterArticles(items, next.query, next.topic)).toEqual([items[0]])
})

it('All topics exits search and displays every article', () => {
  const next = changeBlogTopic('all')
  expect(filterArticles(items, next.query, next.topic)).toEqual(items)
})

it('clearing search returns to All topics', () => {
  const searched = changeBlogQuery({ query: '', topic: 'sleep' }, 'Nutrition')
  const cleared = changeBlogQuery(searched, '')
  expect(cleared).toEqual({ query: '', topic: 'all' })
  expect(filterArticles(items, cleared.query, cleared.topic)).toEqual(items)
})