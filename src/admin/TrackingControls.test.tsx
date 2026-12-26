import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({
  rows: [] as { provider: string; enabled: boolean }[],
  save: vi.fn(),
}))
vi.mock('../lib/trackingScripts', () => ({
  TRACKING_SCRIPTS: [
    ['google_analytics', 'Google Analytics', 'Page-view reports'],
    ['gtm', 'Google Tag Manager (GTM)', 'Marketing tag container'],
    ['hyros', 'Hyros', 'Advertising attribution'],
    ['yespo', 'Yespo', 'Marketing web tracking'],
  ],
  readTrackingScripts: async () => state.rows,
  saveTrackingScript: state.save,
}))
import { TrackingControls } from './TrackingControls'

const providers = ['google_analytics', 'gtm', 'hyros', 'yespo']
describe('Tracking Scripts panel', () => {
  beforeEach(() => {
    state.rows = providers.map(provider => ({ provider, enabled: true }))
    state.save.mockReset()
    state.save.mockImplementation(async ({ provider, enabled }) => {
      state.rows = state.rows.map(row => row.provider === provider ? { ...row, enabled } : row)
      return { provider, enabled }
    })
  })
  afterEach(cleanup)
  function mount() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><TrackingControls /></QueryClientProvider>)
    return client
  }
  it('shows Hub and Lovable analytics as read-only before the installed scripts', async () => {
    mount()
    expect(screen.getByRole('region', { name: 'Tracking Scripts' })).toBeInTheDocument()
    expect(await screen.findByRole('switch', { name: 'Google Analytics' })).toBeChecked()
    const names = screen.getAllByRole('switch').map(input => input.getAttribute('aria-label'))
    expect(names).toEqual(['Hub Analytics', 'Lovable Analytics', 'Google Analytics', 'Google Tag Manager (GTM)', 'Hyros', 'Yespo'])
    expect(screen.getByRole('switch', { name: 'Hub Analytics' })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'Hub Analytics' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Hub Analytics' }).closest('.adm-tracking-option')).toHaveClass('is-muted')
    expect(screen.getByRole('switch', { name: 'Lovable Analytics' })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'Lovable Analytics' }).closest('.adm-tracking-option')).not.toHaveClass('is-muted')
    expect(screen.getByRole('switch', { name: 'Lovable Analytics' })).toBeChecked()
    expect(screen.queryByText(/: Off/)).not.toBeInTheDocument()
  })
  it('marks an off script and saves only that script when changed', async () => {
    state.rows = state.rows.map(row => ({ ...row, enabled: row.provider !== 'gtm' }))
    mount()
    const gtm = await screen.findByRole('switch', { name: 'Google Tag Manager (GTM)' })
    expect(gtm).not.toBeChecked()
    expect(gtm.closest('.adm-tracking-option')).toHaveClass('is-off')
    fireEvent.click(gtm)
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1))
    expect(state.save.mock.calls[0]?.[0]).toEqual({ provider: 'gtm', enabled: true })
  })
})
