import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({
  rows: [] as { provider: string; enabled: boolean; container: string }[],
  save: vi.fn(),
  containerSave: vi.fn(),
}))
vi.mock('../lib/trackingScripts', () => ({
  TRACKING_SCRIPTS: [
    ['google_analytics', 'Google Analytics', 'Traffic sources and campaign performance, content and engagement analysis, funnel and conversion analysis, and audience segmentation'],
    ['gtm', 'Google Tag Manager (GTM)', 'Analytics and conversion tracking across multiple platforms, remarketing and ad pixel management, event tracking'],
    ['hyros', 'Hyros', 'Server-side, first-party ad attribution platform that links clicks to sales across long, multi-step funnels and sends that revenue picture back to Meta and Google so their algorithms optimize on real conversions. More accurate credit for paid spend where standard browser pixels lose the user.'],
    ['yespo', 'Yespo', 'Customer Data Platform (CDP) to unify first-party customer data into 360° profiles and use it to automate personalized journeys across email, SMS, push, and messaging channels. Turns behavioral data into triggered, personalized campaigns.'],
  ],
  TRACKING_CONTAINERS: {
    google_analytics: { label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX' },
    gtm: { label: 'Container ID', placeholder: 'GTM-XXXXXXX' },
    hyros: { label: 'Account ID', placeholder: '222443' },
    yespo: { label: 'Script ID', placeholder: 'Yespo script ID' },
  },
  readTrackingScripts: async () => state.rows,
  saveTrackingScript: state.save,
  saveTrackingContainer: state.containerSave,
}))
const access = vi.hoisted(() => ({ admin: true }))
vi.mock('./role', () => ({ canChangeTracking: () => access.admin }))
import { TrackingControls } from './TrackingControls'

const providers = ['google_analytics', 'gtm', 'hyros', 'yespo']
describe('Tracking Scripts panel', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    state.rows = providers.map(provider => ({ provider, enabled: true, container: `${provider}-container` }))
    state.save.mockReset()
    state.containerSave.mockReset()
    state.containerSave.mockImplementation(async ({ provider, container }) => {
      state.rows = state.rows.map(row => row.provider === provider ? { ...row, container } : row)
      return { provider, container }
    })
    state.save.mockImplementation(async ({ provider, enabled }) => {
      state.rows = state.rows.map(row => row.provider === provider ? { ...row, enabled } : row)
      return { provider, enabled }
    })
  })
  afterEach(() => { cleanup(); vi.restoreAllMocks() })
  function mount() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><TrackingControls /></QueryClientProvider>)
    return client
  }
  it('lets an Operator see the scripts but not change them', async () => {
    access.admin = false
    try {
      mount()
      const toggle = await screen.findByRole('switch', { name: 'Google Analytics' })
      expect(toggle).toBeChecked()
      expect(toggle).toBeDisabled()
      expect(screen.getByRole('textbox', { name: 'Google Analytics Measurement ID' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Save Google Analytics Measurement ID' })).toBeDisabled()
      fireEvent.click(toggle)
      expect(state.save).not.toHaveBeenCalled()
      expect(screen.getByText(/Only an Admin can change these settings/)).toBeInTheDocument()
    } finally { access.admin = true }
  })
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
    expect(screen.getByRole('switch', { name: 'Lovable Analytics' }).closest('.adm-tracking-option')).toHaveClass('is-muted')
    expect(screen.getByRole('switch', { name: 'Lovable Analytics' })).toBeChecked()
    expect(screen.queryByText(/: Off/)).not.toBeInTheDocument()
  })
  it('edits and saves a provider container', async () => {
    mount()
    const input = await screen.findByRole('textbox', { name: 'Google Tag Manager (GTM) Container ID' })
    expect(input).toHaveValue('gtm-container')
    const button = screen.getByRole('button', { name: 'Save Google Tag Manager (GTM) Container ID' })
    expect(button).toBeDisabled()
    fireEvent.change(input, { target: { value: 'GTM-NEW123' } })
    expect(button).toBeEnabled()
    fireEvent.click(button)
    await waitFor(() => expect(state.containerSave).toHaveBeenCalledTimes(1))
    expect(state.containerSave.mock.calls[0]?.[0]).toEqual({ provider: 'gtm', container: 'GTM-NEW123' })
  })
  it('does not save an empty container', async () => {
    mount()
    const input = await screen.findByRole('textbox', { name: 'Google Analytics Measurement ID' })
    fireEvent.change(input, { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Save Google Analytics Measurement ID' })).toBeDisabled()
    expect(state.containerSave).not.toHaveBeenCalled()
  })
  it('marks an off script and saves only that script when changed', async () => {
    state.rows = state.rows.map(row => ({ ...row, enabled: row.provider !== 'gtm' }))
    mount()
    const gtm = await screen.findByRole('switch', { name: 'Google Tag Manager (GTM)' })
    expect(gtm).not.toBeChecked()
    fireEvent.click(gtm)
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Turn on Google Tag Manager (GTM) website-wide?'))
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1))
    expect(state.save.mock.calls[0]?.[0]).toEqual({ provider: 'gtm', enabled: true })
  })
  it.each(['Google Analytics', 'Google Tag Manager (GTM)', 'Hyros', 'Yespo'])('does not enable %s when confirmation is cancelled', async label => {
    state.rows = state.rows.map(row => ({ ...row, enabled: false }))
    vi.mocked(window.confirm).mockReturnValue(false)
    mount()
    const toggle = await screen.findByRole('switch', { name: label })
    fireEvent.click(toggle)
    expect(window.confirm).toHaveBeenCalledTimes(1)
    expect(state.save).not.toHaveBeenCalled()
    expect(toggle).not.toBeChecked()
  })
  it.each(['Google Analytics', 'Google Tag Manager (GTM)', 'Hyros', 'Yespo'])('does not disable %s when confirmation is cancelled', async label => {
    vi.mocked(window.confirm).mockReturnValue(false)
    mount()
    const toggle = await screen.findByRole('switch', { name: label })
    fireEvent.click(toggle)
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining(`Turn off ${label} website-wide?`))
    expect(state.save).not.toHaveBeenCalled()
    expect(toggle).toBeChecked()
  })
  it('turns a script off after confirmation', async () => {
    mount()
    fireEvent.click(await screen.findByRole('switch', { name: 'Google Analytics' }))
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1))
    expect(state.save.mock.calls[0]?.[0]).toEqual({ provider: 'google_analytics', enabled: false })
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Turn off Google Analytics website-wide?'))
  })
})
