import { describe, expect, test } from 'bun:test'
import { combinedHubRows, type HubPage, type HubRow } from '../src/admin/hubAnalytics'

const page: HubPage = { kind: 'problem', slug: 'low-energy', title: 'Low energy', path: '/interests/low-energy', views: 12, visits: 3, median_seconds: 10, total_seconds: 60, last_view: '2026-12-23T01:00:00Z' }
const catalog: HubRow[] = [
  { key: 'problem:low-energy', title: 'Low energy', type: 'Interest', url: page.path },
  { key: 'page:search', title: 'Search', type: 'Search', url: '/search' },
  { key: 'instagram:post', title: 'Instagram post', type: 'Instagram post', url: 'https://instagram.com/p/post', external: true },
  { key: 'social:linkedin', title: 'LinkedIn', type: 'Social media platform', url: 'https://linkedin.com', external: true },
]
describe('Combined Hub table', () => {
  test('includes Interests, Instagram, FAQ, social and Search in one table without replacing view/time metrics', () => {
    const rows = combinedHubRows([page], [{ kind: 'instagram', slug: 'post', opens: 7, last_open: null }, { kind: 'faq', slug: 'What is biohacking?', path: '/', opens: 3, last_open: null }], catalog)
    expect(rows.map(r => r.type).sort()).toEqual(['FAQ', 'Instagram post', 'Interest', 'Search', 'Social media platform'])
    expect(rows.find(r => r.type === 'Interest')).toMatchObject({ views: 12, median_seconds: 10, total_seconds: 60 })
    expect(rows.find(r => r.type === 'Instagram post')).toMatchObject({ opens: 7 })
    expect(rows.find(r => r.type === 'FAQ')).toMatchObject({ views: 3, opens: undefined })
    expect(rows.filter(r => r.key === 'problem:low-energy')).toHaveLength(1)
  })
  test('does not invent interaction traffic sources or time statistics', () => {
    const rows = combinedHubRows([page], [{ kind: 'social', slug: 'linkedin', opens: 4, last_open: '2026-12-23' }], catalog, true)
    expect(rows.find(r => r.type === 'Social media platform')?.opens).toBeUndefined()
    expect(rows.find(r => r.type === 'Social media platform')?.last).toBeUndefined()
    expect(rows.find(r => r.type === 'Interest')?.views).toBe(12)
  })
  test('keeps FAQ openings from different pages distinct and excludes non-Hub pages', () => {
    const rows = combinedHubRows([{ ...page, kind: 'article' }], ['/', '/articles/test'].map(path => ({ kind: 'faq' as const, slug: 'Same question', path, opens: 1, last_open: null })), [])
    expect(rows).toHaveLength(2)
    expect(new Set(rows.map(r => r.key)).size).toBe(2)
    expect(rows.every(r => r.views === 1 && r.opens === undefined)).toBe(true)
  })
  test('does not attribute FAQ expansion views to a selected traffic source', () => {
    const rows = combinedHubRows([], [{ kind: 'faq', slug: 'Question', path: '/', opens: 2, last_open: '2026-12-23' }], [], true)
    expect(rows[0].views).toBeUndefined()
    expect(rows[0].opens).toBeUndefined()
    expect(rows[0].last).toBeUndefined()
  })
})