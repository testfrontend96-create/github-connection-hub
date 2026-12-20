import { describe, expect, it } from 'vitest'
import { analyticsPath, analyticsSections, analyticsTitle, sortAnalyticsPages, type AnalyticsPage } from '../src/admin/analyticsData'

const page = (kind: string, slug: string, views: number, total_seconds = 0): AnalyticsPage => ({ kind, slug, views, visits: 0, avg_seconds: null, total_seconds, last_view: null })

describe('Admin analytics', () => {
  it('sorts pages by number of views, most viewed first', () => {
    const sorted = sortAnalyticsPages([page('article', 'a', 3), page('page', 'home', 40), page('episode', 'e', 0, 90), page('topic', 't', 12)])
    expect(sorted.map((p) => p.views)).toEqual([40, 12, 3, 0])
  })

  it('breaks equal views by time spent', () => {
    expect(sortAnalyticsPages([page('article', 'a', 5, 10), page('article', 'b', 5, 80)]).map((p) => p.slug)).toEqual(['b', 'a'])
  })

  it('names and addresses main pages and item pages', () => {
    expect(analyticsPath('page', 'home')).toBe('/')
    expect(analyticsPath('page', 'knowledge-base')).toBe('/knowledge-base')
    expect(analyticsPath('article', 'x')).toBe('/articles/x')
    expect(analyticsPath('entity', 'zinc')).toBe('/knowledge/zinc')
    expect(analyticsTitle('page', 'knowledge-base')).toBe('Insights')
    expect(analyticsTitle('entity', 'zinc', { name: 'Zinc' })).toBe('Zinc')
    expect(analyticsTitle('entity', 'gone')).toBe('gone')
  })

  it('totals views per section in the requested navigation order regardless of views', () => {
    const s = analyticsSections([page('article', 'a', 3), page('article', 'b', 4), page('page', 'home', 40)])
    expect(s.map((x) => [x.label, x.views, x.pages])).toEqual([['Main pages', 40, 1], ['Blog', 7, 2]])
    const sections = analyticsSections([page('biohacker', 'b', 100), page('entity', 'e', 90), page('episode', 'p', 80), page('article', 'a', 70), page('page', 'home', 1)])
    expect(sections.map((x) => x.label)).toEqual(['Main pages', 'Blog', 'Podcast', 'Insights', 'Biohackers'])
  })
})
