import { expect, test } from 'bun:test'
import { PILLARS, T, E } from '../src/lib/data'
import { TOPIC_OPTS } from '../src/admin/schemas'
import { changeBlogTopic } from '../src/lib/blogFilters'
import { filterArticles } from '../src/lib/browsing'
import { pageSeo, sitemapEntries } from '../src/lib/seo'

const added = ['Peptides', 'Meditation', 'Fitness', 'Mitochondria', 'Genetics', 'Aesthetics', 'Supplements', 'Fasting', 'Inflammation', 'Nootropics']

for (const name of added) {
  test(`${name} is a shared, selectable topic with its own public page`, () => {
    const slug = name.toLowerCase()
    expect(PILLARS).toContainEqual([slug, name])
    expect(TOPIC_OPTS()).toContainEqual([slug, name])
    expect(T[slug].name).toBe(name)
    expect(T[slug].image).toMatch(/^\/__l5e\/assets-v1\//)
    for (const entry of T[slug].beginnerPath) expect(E[entry]).toBeDefined()
    expect(pageSeo(`/topics/${slug}`).noindex).toBeFalsy()
    expect(sitemapEntries().map(x => x.path)).toContain(`/topics/${slug}`)
    const items = [
      { title: `${name} article`, topics: [slug] },
      { title: 'Sleep article', topics: ['sleep'] },
    ]
    const next = changeBlogTopic(slug)
    expect(filterArticles(items, next.query, next.topic)).toEqual([items[0]])
    expect(filterArticles([items[1]], next.query, next.topic)).toEqual([])
  })
}

test('adding topics retains the existing ten Hub choices', () => {
  const original = ['longevity', 'sleep', 'nutrition', 'performance', 'recovery', 'tracking', 'hormones', 'cognition', 'metabolic-health', 'skincare']
  expect(PILLARS.map(([slug]) => slug).sort()).toEqual([...original, ...added.map(x => x.toLowerCase())].sort())
})