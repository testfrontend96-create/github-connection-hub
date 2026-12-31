import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HISTORICAL, changePercent, percentage } from './performanceData'
const mocks = vi.hoisted(() => ({ run: vi.fn(), insert: vi.fn(), read: vi.fn() }))
vi.mock('./performanceBenchmark', () => ({ runBrowserBenchmark: mocks.run }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ order: () => ({ order: () => ({ limit: mocks.read }) }) }), insert: mocks.insert }) } }))
vi.mock('../lib/hubAddress', () => ({ hubPath: (s: string) => s }))
import { PagePerformance } from './PagePerformance'
function show() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><PagePerformance /></QueryClientProvider>) }
describe('Page Performance', () => {
  beforeEach(() => { mocks.run.mockReset(); mocks.insert.mockReset(); mocks.read.mockReset(); mocks.read.mockResolvedValue({ data: [], error: null }); mocks.insert.mockResolvedValue({ error: null }); vi.spyOn(window, 'open').mockReturnValue({} as Window) })
  afterEach(() => { cleanup(); vi.restoreAllMocks() })
  it('calculates changes from the earlier measured values and handles missing or zero baselines', () => {
    expect(percentage(changePercent(10, 4))).toBe('-60.0%')
    expect(percentage(changePercent(1827, 1696))).toBe('-7.2%')
    expect(percentage(changePercent(1096, 2376))).toBe('+116.8%')
    expect(changePercent(0, 1)).toBeNull()
    expect(changePercent(null, 1)).toBeNull()
    expect(changePercent(1, null)).toBeNull()
  })
  it('shows separate mobile and desktop historical comparisons', async () => {
    show(); await screen.findByText('No browser benchmarks saved yet. The earlier lab measurements are below.')
    expect(screen.getByText('9,180 ms')).toBeInTheDocument()
    expect(screen.getByText('-60.0%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desktop lab test' }))
    expect(screen.getByText('1,440 ms')).toBeInTheDocument()
    expect(screen.getByText('-33.3%')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Run Google PageSpeed/ })).toHaveAttribute('href', expect.stringContaining('pagespeed.web.dev'))
  })
  it('prevents duplicate runs, saves the actual screen width and compares only matching checks', async () => {
    mocks.read.mockResolvedValue({ data: [{ id: 'old', created_at: new Date().toISOString(), url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.before }], error: null })
    let finish!: (data: unknown) => void
    mocks.run.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    show(); await within(screen.getByRole('region', { name: 'Recent browser benchmarks' })).findByText('9,108 ms')
    fireEvent.click(screen.getByRole('button', { name: 'Run benchmarks' }))
    expect(screen.getByRole('button', { name: 'Running benchmarks…' })).toBeDisabled()
    finish({ url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.after })
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1))
    expect(mocks.insert.mock.calls[0]?.[0]).toMatchObject({ url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.after })
    expect(mocks.run).toHaveBeenCalledTimes(1)
  })
  it('adds each completed run as a dated row without replacing earlier runs', async () => {
    mocks.read.mockResolvedValue({ data: [{ id: 'old', created_at: '2026-12-30T20:00:00Z', url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.before }], error: null })
    mocks.run.mockResolvedValue({ url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.after })
    show()
    const history = within(screen.getByRole('region', { name: 'Recent browser benchmarks' }))
    await history.findByText('9,108 ms')
    expect(history.getByRole('columnheader', { name: 'Largest paint (LCP)' })).toBeInTheDocument()
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Run benchmarks' }))
      await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(i + 1))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Run benchmarks' })).toBeEnabled())
    }
    expect(history.getAllByRole('row')).toHaveLength(4)
    expect(history.getByText('12/30/2026, 12:00:00 PM')).toBeInTheDocument()
    expect(history.getAllByText('9,180 ms')).toHaveLength(2)
    expect(history.getByText('9,108 ms')).toBeInTheDocument()
  })
  it('shows blocked-pop-up and benchmark failures without deleting old results', async () => {
    show(); await screen.findByText('No browser benchmarks saved yet. The earlier lab measurements are below.')
    vi.mocked(window.open).mockReturnValue(null)
    fireEvent.click(screen.getByRole('button', { name: 'Run benchmarks' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Allow pop-ups')
    vi.mocked(window.open).mockReturnValue({} as Window)
    mocks.run.mockRejectedValue(new Error('The test window was closed.'))
    fireEvent.click(screen.getByRole('button', { name: 'Run benchmarks' }))
    await screen.findByText('The test window was closed.')
    expect(screen.getByRole('button', { name: 'Run benchmarks' })).toBeEnabled()
    expect(mocks.insert).not.toHaveBeenCalled()
  })
  it('keeps a completed result visible when saving fails and allows retry', async () => {
    mocks.insert.mockResolvedValueOnce({ error: { message: 'offline' } })
    mocks.run.mockResolvedValue({ url: 'http://localhost/', width: 390, metrics: HISTORICAL.mobile.after })
    show(); await screen.findByText('No browser benchmarks saved yet. The earlier lab measurements are below.')
    fireEvent.click(screen.getByRole('button', { name: 'Run benchmarks' }))
    await screen.findByRole('button', { name: 'Retry saving' })
    expect(screen.getAllByText('9,180 ms').length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Retry saving' }))
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(2))
  })
})
