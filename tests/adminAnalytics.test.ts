import { describe, expect, it } from 'vitest'
import { analyticsPath, analyticsSectionKind, analyticsSectionLabel, analyticsSections, analyticsTitle, analyticsViewScale, sortAnalyticsPages, type AnalyticsPage } from '../src/admin/analyticsData'

const page = (kind: string, slug: string, views: number, total_seconds = 0): AnalyticsPage => ({ kind, slug, views, visits: 0, median_seconds: null, total_seconds, last_view: null })

describe('Admin analytics', () => {
  it('names Biohackers pages after the person, never their professional title', () => {
    expect(analyticsTitle('biohacker', 'alex-kikel', { name: 'Alex Kikel', title: 'Owner, The Prep Coach' })).toBe('Alex Kikel')
    expect(analyticsTitle('biohacker', 'missing', { title: 'Professional description' })).toBe('missing')
    expect(analyticsTitle('page', 'biohackers')).toBe('Top Biohackers')
    expect(analyticsTitle('article', 'a', { title: 'Article title', name: 'Author name' })).toBe('Article title')
  })
  it('labels Insights detail rows by entry type while retaining other section names', () => {
    expect(analyticsSectionLabel(page('topic', 'sleep', 1))).toBe('Insights - Topic')
    for (const type of ['Protocol', 'Supplement', 'Compound', 'Biomarker', 'Concept', 'Device', 'Diagnostic', 'Environmental']) {
      expect(analyticsSectionLabel(page('entity', 'entry', 1), type)).toBe(`Insights - ${type}`)
    }
    expect(analyticsSectionLabel(page('entity', 'missing', 1))).toBe('Insights')
    expect(analyticsSectionLabel(page('article', 'article', 1))).toBe('Blog')
    expect(analyticsSectionLabel(page('page', 'knowledge-base', 1))).toBe('Main pages')
  })
  it('uses equal whole-view ticks from zero that cover the busiest day', () => {
    expect(analyticsViewScale([{ views: 73 }, { views: 2 }])).toEqual([0, 20, 40, 60, 80])
    expect(analyticsViewScale([{ views: 201 }])).toEqual([0, 100, 200, 300, 400])
    expect(analyticsViewScale([{ views: 1 }])).toEqual([0, 1, 2, 3, 4])
    expect(analyticsViewScale([])).toEqual([0, 1, 2, 3, 4])
  })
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
    expect(s.map((x) => [x.label, x.views, x.pages])).toEqual([['Main pages', 40, 1], ['Blog', 7, 2], ['Biohackers', 0, 0]])
    const sections = analyticsSections([page('biohacker', 'b', 100), page('entity', 'e', 90), page('episode', 'p', 80), page('article', 'a', 70), page('page', 'home', 1)])
    expect(sections.map((x) => x.label)).toEqual(['Main pages', 'Blog', 'Podcast', 'Insights', 'Biohackers'])
  })

  it('includes topic pages in Insights instead of a separate Topics section', () => {
    const entry = page('entity', 'zinc', 5, 20)
    const topic = page('topic', 'supplements', 7, 30)
    expect(analyticsSectionKind(topic)).toBe('entity')
    expect(analyticsSections([entry, topic])).toEqual([
      { kind: 'entity', label: 'Insights', views: 12, pages: 2, seconds: 50 },
      { kind: 'biohacker', label: 'Biohackers', views: 0, pages: 0, seconds: 0 },
    ])
  })

  it('keeps Biohackers available when no visits have been recorded', () => {
    expect(analyticsSections([])).toEqual([{ kind: 'biohacker', label: 'Biohackers', views: 0, pages: 0, seconds: 0 }])
  })

  it('keeps the Biohackers directory in Main pages and profiles in Biohackers', () => {
    const directory = page('page', 'biohackers', 8, 60)
    const profile = page('biohacker', 'someone', 3, 20)
    expect([directory, profile].map(analyticsSectionKind)).toEqual(['page', 'biohacker'])
    expect(analyticsSectionLabel(directory)).toBe('Main pages')
    expect(analyticsSectionLabel(profile)).toBe('Biohackers')
    expect([directory, profile].filter(p => analyticsSectionKind(p) === 'page')).toEqual([directory])
    expect([directory, profile].filter(p => analyticsSectionKind(p) === 'biohacker')).toEqual([profile])
    expect(analyticsSections([directory, profile])).toEqual([
      { kind: 'page', label: 'Main pages', views: 8, pages: 1, seconds: 60 },
      { kind: 'biohacker', label: 'Biohackers', views: 3, pages: 1, seconds: 20 },
    ])
    expect(analyticsPath(directory.kind, directory.slug)).toBe('/biohackers')
  })
})
