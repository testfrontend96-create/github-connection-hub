import { describe, expect, it } from 'vitest'
import { combinedHubRows, type HubPage } from './hubAnalytics'

describe('homepage destination openings', () => {
  it('adds articles, podcasts, Biohackers and other links to Hub activity without counting them as views', () => {
    const paths = ['/articles/story', '/podcast/show', '/biohackers/person', '/knowledge/entry', 'https://example.org/']
    const rows = combinedHubRows([], paths.map((path, i) => ({ kind: 'link', slug: path, path, title: `Destination ${i}`, opens: i + 1, last_open: null })), [])
    for (const [i, path] of paths.entries()) expect(rows.find(row => row.url === path)).toMatchObject({ title: `Destination ${i}`, opens: i + 1 })
    expect(rows.every(row => row.views === undefined)).toBe(true)
  })
  it('merges an Interest link with its existing row and preserves views and time', () => {
    const page: HubPage = { kind: 'problem', slug: 'sleep', path: '/interests/sleep', title: 'Sleep', views: 5, visits: 2, median_seconds: 8, total_seconds: 16, last_view: null }
    const rows = combinedHubRows([page], [{ kind: 'link', slug: page.path, path: page.path, opens: 3, last_open: null }], [])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ title: 'Sleep', views: 5, opens: 3, median_seconds: 8 })
  })
  it('does not claim source attribution for link-opening counts', () => {
    expect(combinedHubRows([], [{ kind: 'link', slug: '/blog', opens: 3, last_open: null }], [], true)[0]?.opens).toBeUndefined()
  })
})