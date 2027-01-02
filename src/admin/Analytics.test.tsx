import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { AnalyticsData } from './analyticsData'

const state = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), setParams: vi.fn() }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { rpc: state.rpc, from: state.from } }))
vi.mock('@/lib/hubRouter', () => ({ useSearchParams: () => [new URLSearchParams(), state.setParams] }))
vi.mock('../lib/data', () => ({ A: { story: { title: 'Test article', date: '2026-12-15' } }, E: {}, EP: { show: { title: 'Test episode', date: '2026-12-20' } }, H: {}, KIND_LABEL: {}, PR: {}, T: {}, faqs: [], instagram: { posts: [], account: { handle: 'test' } }, social: [] }))
import { Analytics } from './Analytics'

function stats(views: number, days = 30, pages?: AnalyticsData['pages']): AnalyticsData {
  return { days, totals: { views, pages: 1, visits: views, total_seconds: 10, median_seconds: 10 }, pages: pages ?? [{ kind: 'page', slug: 'home', views, visits: views, total_seconds: 10, median_seconds: 10, last_view: null }], daily: [], hourly: [], sources: [{ source: 'direct', views }], referrers: [] }
}

function statValue(label: string, value: string) {
  const labelElement = screen.getByText(label, { selector: 'dt, dt > span', exact: true })
  const term = labelElement.closest('dt')
  expect(term).not.toBeNull()
  return within(term!.closest('div')!).getByText(value, { selector: 'dd' })
}
describe('Traffic Stats refresh', () => {
  beforeEach(() => {
    state.rpc.mockReset()
    state.from.mockReset()
    state.from.mockImplementation(() => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) }))
    state.setParams.mockReset()
    state.rpc.mockImplementation(async (name: string, args?: { _days: number }) => ({ data: name === 'hub_traffic_stats' ? stats(12, args?._days) : name === 'hub_visitor_stats' ? { visitors: 3, sections: { hub: 1, article: 2 }, median_daily_visitors: 2.5, section_median_daily_visitors: { hub: 1, article: 1.5 } } : { activity: [] }, error: null }))
  })
  afterEach(cleanup)
  it('keeps content mounted during filter loading and avoids scroll resets for filter and search changes', async () => {
    render(<Analytics />)
    await screen.findByRole('button', { name: 'Refresh data' })
    const sourceButton = screen.getByRole('button', { name: /^Direct / })
    const sectionButton = screen.getByRole('button', { name: /^Hub / })
    state.rpc.mockImplementation(() => new Promise(() => {}))
    fireEvent.click(sourceButton)
    expect(screen.getByRole('button', { name: /^Direct / })).toBe(sourceButton)
    expect(statValue('Views', '12')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Hub / })).toBe(sectionButton)
    fireEvent.click(sectionButton)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), { target: { value: 'Hub' } })
    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
    expect(state.setParams).toHaveBeenCalledTimes(4)
    for (const call of state.setParams.mock.calls) {
      expect(call[1]).toEqual({ replace: true, preventScrollReset: true })
      const next = call[0](new URLSearchParams('tab=analytics&analyticsPage=2&referrerPage=3'))
      expect(next.toString()).toBe('tab=analytics')
    }
  })

  it('shows publication dates in a column before Last viewed without repeating them below page addresses', async () => {
    const page = (kind: string, slug: string): AnalyticsData['pages'][number] => ({ kind, slug, views: 2, visits: 2, total_seconds: 10, median_seconds: 10, last_view: '2027-01-01T12:00:00Z' })
    state.rpc.mockImplementation(async (name: string) => ({ data: name === 'hub_traffic_stats' ? stats(6, 30, [page('page', 'home'), page('article', 'story'), page('episode', 'show')]) : name === 'hub_visitor_stats' ? { visitors: 3, sections: { hub: 1, article: 2 }, median_daily_visitors: 2.5, section_median_daily_visitors: { hub: 1, article: 1.5 } } : { activity: [] }, error: null }))
    render(<Analytics />)

    expect((await screen.findAllByRole('columnheader')).map(header => header.textContent)).toEqual(['Page', 'Section', 'Views', 'Median time', 'Total time', 'Publish date', 'Last viewed'])
    const articleRow = screen.getByRole('link', { name: 'Test article' }).closest('tr')
    const episodeRow = screen.getByRole('link', { name: 'Test episode' }).closest('tr')
    const homeRow = screen.getByRole('link', { name: 'Hub' }).closest('tr')
    expect(articleRow).not.toBeNull()
    expect(episodeRow).not.toBeNull()
    expect(homeRow).not.toBeNull()
    expect(within(articleRow!).getByText('2026-12-15')).toBeInTheDocument()
    expect(within(episodeRow!).getByText('2026-12-20')).toBeInTheDocument()
    expect(within(homeRow!).getByText('2026-10-19')).toBeInTheDocument()
    expect(within(homeRow!).queryByText('—')).not.toBeInTheDocument()
    expect(screen.queryByText(/Published/)).not.toBeInTheDocument()
  })
  it('shows median daily page views and the requested Stats order', async () => {
    const data = { ...stats(14, 30), daily: [
      { day: '2026-12-17', views: 0, seconds: 0 },
      { day: '2026-12-18', views: 2, seconds: 0 },
      { day: '2026-12-29', views: 4, seconds: 0 },
      { day: '2026-12-29', views: 5, seconds: 0 },
      { day: '2026-12-30', views: 8, seconds: 0 },
    ] }
    state.rpc.mockImplementation(async (name: string) => ({ data: name === 'hub_traffic_stats' ? data : name === 'hub_visitor_stats' ? { visitors: 3, sections: { hub: 1, article: 2 }, median_daily_visitors: 2.5, section_median_daily_visitors: { hub: 1, article: 1.5 } } : { activity: [] }, error: null }))
    render(<Analytics />)
    expect(await screen.findByText('Median page views per day')).toBeInTheDocument()
    expect(screen.queryByText('Pages visited')).not.toBeInTheDocument()
    expect(screen.getAllByRole('term').map(term => term.querySelector('.adm-an-stat-label-full')?.textContent ?? term.textContent)).toEqual(['Median visitors per day', 'Visitors', 'Median page views per day', 'Views', 'Median time on page', 'Total time spent'])
    expect(screen.getByText('Median views / day', { selector: '.adm-an-stat-label-mobile' })).toBeInTheDocument()
    expect(statValue('Median visitors per day', '3')).toBeInTheDocument()
    expect(statValue('Visitors', '3')).toBeInTheDocument()
    expect(statValue('Median page views per day', '5')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Hub / }))
    expect(statValue('Median visitors per day', '1')).toBeInTheDocument()
    expect(statValue('Visitors', '1')).toBeInTheDocument()
  })

  it('shows no daily median when no visitor days have been recorded', async () => {
    state.rpc.mockImplementation(async (name: string) => ({ data: name === 'hub_traffic_stats' ? stats(12) : name === 'hub_visitor_stats' ? { visitors: 0, sections: {}, median_daily_visitors: null, section_median_daily_visitors: {} } : { activity: [] }, error: null }))
    render(<Analytics />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    expect(statValue('Median visitors per day', '—')).toBeInTheDocument()
    expect(statValue('Visitors', '0')).toBeInTheDocument()
  })

  it('refreshes both datasets, retains filters and visible figures, and prevents duplicate refreshes', async () => {
    render(<Analytics />)
    await screen.findByRole('button', { name: 'Refresh data' })
    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /^Direct / }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    const resolvers: (() => void)[] = []
    state.rpc.mockClear()
    state.rpc.mockImplementation((name: string) => new Promise(resolve => resolvers.push(() => resolve({ data: name === 'hub_traffic_stats' ? stats(29, 7) : name === 'hub_visitor_stats' ? { visitors: 3, sections: { hub: 1, article: 2 }, median_daily_visitors: 2.5, section_median_daily_visitors: { hub: 1, article: 1.5 } } : { activity: [] }, error: null }))))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    expect(screen.getByRole('button', { name: 'Refreshing…' })).toBeDisabled()
    expect(statValue('Views', '12')).toBeInTheDocument()
    await waitFor(() => expect(state.rpc).toHaveBeenCalledTimes(3))
    expect(state.rpc).toHaveBeenCalledWith('hub_traffic_stats', { _days: 7, _source: 'direct' })
    expect(state.rpc).toHaveBeenCalledWith('hub_activity_analytics', { _days: 7 })
    expect(state.rpc).toHaveBeenCalledWith('hub_visitor_stats', { _days: 7, _source: 'direct' })
    resolvers.forEach(resolve => resolve())
    await waitFor(() => expect(statValue('Views', '29')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled()
  })
  it('keeps previous figures on failure and permits another refresh', async () => {
    render(<Analytics />)
    await screen.findByRole('button', { name: 'Refresh data' })
    state.rpc.mockRejectedValue(new Error('offline'))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    expect(await screen.findByText('Unable to refresh traffic stats. Please try again.')).toBeInTheDocument()
    expect(statValue('Views', '12')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    state.rpc.mockImplementation(async (name: string) => ({ data: name === 'hub_traffic_stats' ? stats(29) : name === 'hub_visitor_stats' ? { visitors: 3, sections: { hub: 1, article: 2 }, median_daily_visitors: 2.5, section_median_daily_visitors: { hub: 1, article: 1.5 } } : { activity: [] }, error: null }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    await waitFor(() => expect(statValue('Views', '29')).toBeInTheDocument())
    expect(screen.queryByText('Unable to refresh traffic stats. Please try again.')).not.toBeInTheDocument()
  })
})