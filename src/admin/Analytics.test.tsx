import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AnalyticsData } from './analyticsData'

const state = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { rpc: state.rpc } }))
vi.mock('@/lib/hubRouter', () => ({ useSearchParams: () => [new URLSearchParams(), vi.fn()] }))
vi.mock('../lib/data', () => ({ A: {}, E: {}, EP: {}, H: {}, KIND_LABEL: {}, PR: {}, T: {}, faqs: [], instagram: { posts: [], account: { handle: 'test' } }, social: [] }))
import { Analytics } from './Analytics'

function stats(views: number, days = 30): AnalyticsData {
  return { days, totals: { views, pages: 1, visits: views, total_seconds: 10, median_seconds: 10 }, pages: [{ kind: 'page', slug: 'home', views, visits: views, total_seconds: 10, median_seconds: 10, last_view: null }], daily: [], hourly: [], sources: [{ source: 'direct', views }], referrers: [] }
}
describe('Traffic Stats refresh', () => {
  beforeEach(() => {
    state.rpc.mockReset()
    state.rpc.mockImplementation(async (name: string, args?: { _days: number }) => ({ data: name === 'hub_traffic_stats' ? stats(12, args?._days) : { activity: [] }, error: null }))
  })
  afterEach(cleanup)
  it('refreshes both datasets, retains filters and visible figures, and prevents duplicate refreshes', async () => {
    render(<Analytics />)
    await screen.findByRole('button', { name: 'Refresh data' })
    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /^Direct / }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    const resolvers: (() => void)[] = []
    state.rpc.mockClear()
    state.rpc.mockImplementation((name: string) => new Promise(resolve => resolvers.push(() => resolve({ data: name === 'hub_traffic_stats' ? stats(29, 7) : { activity: [] }, error: null }))))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    expect(screen.getByRole('button', { name: 'Refreshing…' })).toBeDisabled()
    expect(screen.getByText('12', { selector: 'dd' })).toBeInTheDocument()
    await waitFor(() => expect(state.rpc).toHaveBeenCalledTimes(2))
    expect(state.rpc).toHaveBeenCalledWith('hub_traffic_stats', { _days: 7, _source: 'direct' })
    expect(state.rpc).toHaveBeenCalledWith('hub_activity_analytics', { _days: 7 })
    resolvers.forEach(resolve => resolve())
    await waitFor(() => expect(screen.getByText('29', { selector: 'dd' })).toBeInTheDocument())
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled()
  })
  it('keeps previous figures on failure and permits another refresh', async () => {
    render(<Analytics />)
    await screen.findByRole('button', { name: 'Refresh data' })
    state.rpc.mockRejectedValue(new Error('offline'))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    expect(await screen.findByText('Unable to refresh traffic stats. Please try again.')).toBeInTheDocument()
    expect(screen.getByText('12', { selector: 'dd' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh data' })).toBeEnabled())
    state.rpc.mockImplementation(async (name: string) => ({ data: name === 'hub_traffic_stats' ? stats(29) : { activity: [] }, error: null }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
    await waitFor(() => expect(screen.getByText('29', { selector: 'dd' })).toBeInTheDocument())
    expect(screen.queryByText('Unable to refresh traffic stats. Please try again.')).not.toBeInTheDocument()
  })
})