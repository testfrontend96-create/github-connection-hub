import { expect, test } from 'bun:test'
import { popularityPath, rankTopics, topicViewTotals, shouldCountHubView } from '../src/lib/topicPopularity'
import { topics, articles, PILLARS } from '../src/lib/data'
import snapshot from '../src/data/topic-page-views.json'

test('popularity combines topic-page views and every assigned article page', () => {
  const ts = [{ slug: 'sleep' }, { slug: 'nutrition' }]
  const as = [{ slug: 'a', topics: ['sleep'] }, { slug: 'b', topics: ['sleep'] }, { slug: 'c', topics: ['nutrition'] }]
  const pages = [{ path: '/topics/sleep', views: 2 }, { path: '/articles/a', views: 3 }, { path: '/articles/b', views: 7 }, { path: '/topics/nutrition', views: 10 }]
  expect(topicViewTotals(ts, as, pages)).toEqual({ sleep: 12, nutrition: 10 })
  expect(rankTopics(ts, as, pages).map(t => t.slug)).toEqual(['sleep', 'nutrition'])
})

test('root and both Hub mounts combine without including unrelated pages', () => {
  const pages = [{ path: '/topics/sleep', views: 1 }, { path: '/hub/topics/sleep/', views: 2 }, { path: '/biohackinghub/articles/a?x=1', views: 4 }, { path: '/hub/articles/a', views: 3 }, { path: '/podcast/a', views: 99 }, { path: '/hub-other/topics/sleep', views: 99 }]
  expect(topicViewTotals([{ slug: 'sleep' }], [{ slug: 'a', topics: ['sleep'] }], pages).sleep).toBe(10)
  expect(popularityPath('/hub-other/topics/sleep')).toBe('/hub-other/topics/sleep')
})

test('current article assignments determine which topic receives the views', () => {
  const ts = [{ slug: 'skincare' }, { slug: 'longevity' }]
  const pages = [{ path: '/articles/hair', views: 8 }]
  expect(topicViewTotals(ts, [{ slug: 'hair', topics: ['longevity'] }], pages)).toEqual({ skincare: 0, longevity: 8 })
})

test('ties and unseen topics retain their existing order without mutating input', () => {
  const ts = [{ slug: 'sleep' }, { slug: 'nutrition' }, { slug: 'fasting' }]
  expect(rankTopics(ts, [], []).map(t => t.slug)).toEqual(['sleep', 'nutrition', 'fasting'])
  expect(ts.map(t => t.slug)).toEqual(['sleep', 'nutrition', 'fasting'])
})

test('shared Blog and Hub topic choices follow descending recorded views', () => {
  const totals = topicViewTotals(topics as { slug: string }[], articles as { slug: string; topics?: string[] }[], snapshot.pages)
  const scores = PILLARS.map(([slug]) => totals[slug])
  expect(scores).toEqual([...scores].sort((a, b) => b - a))
  expect(PILLARS).toHaveLength(20)
})

test('only public article and topic visits count, not previews or declared bots', () => {
  expect(shouldCountHubView('www.biohackers.world', '/hub/topics/sleep', 'Chrome')).toBe(true)
  expect(shouldCountHubView('biohacking-hub.lovable.app', '/articles/a', 'Firefox')).toBe(true)
  for (const host of ['localhost', 'id-preview--abc.lovable.app', 'id-preview-6--abc.lovable.app', 'preview--abc.lovable.app'])
    expect(shouldCountHubView(host, '/topics/sleep', 'Chrome')).toBe(false)
  expect(shouldCountHubView('www.biohackers.world', '/hub/admin', 'Chrome')).toBe(false)
  expect(shouldCountHubView('www.biohackers.world', '/hub/topics/sleep', 'Googlebot')).toBe(false)
})