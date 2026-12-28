import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
const state = vi.hoisted(() => ({ rows: [] as { provider: string; enabled: boolean }[], answered: false, fail: false }))
vi.mock('../lib/trackingScripts', () => ({ readTrackingScripts: async () => {
  if (state.fail) throw new Error('Settings unavailable')
  return state.rows
} }))
vi.mock('../lib/consent', () => ({
  needsAnswer: async () => !state.answered,
  onConsentChange: () => () => {},
  readChoice: () => undefined,
  saveChoices: vi.fn(),
}))
import CookieConsent from './CookieConsent'
const providers = ['google_analytics', 'gtm', 'hyros', 'yespo']
describe('privacy popup follows installed tracker switches', () => {
  beforeEach(() => { state.rows = providers.map(provider => ({ provider, enabled: false })); state.answered = false; state.fail = false })
  afterEach(cleanup)
  function mount() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><CookieConsent /></QueryClientProvider>)
    return client
  }
  it('does not automatically ask when all four scripts are off, but allows manual settings', async () => {
    const client = mount()
    await waitFor(() => expect(client.getQueryState(['tracking-scripts'])?.status).toBe('success'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
  it.each(providers)('asks unanswered visitors when %s is enabled', async provider => {
    state.rows = state.rows.map(row => ({ ...row, enabled: row.provider === provider }))
    mount()
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
  it('does not ask visitors who already answered', async () => {
    state.rows = state.rows.map(row => ({ ...row, enabled: true })); state.answered = true
    const client = mount()
    await waitFor(() => expect(client.getQueryState(['tracking-scripts'])?.status).toBe('success'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('restores the prompt after re-enabling and hides it after disabling all trackers', async () => {
    const client = mount()
    await waitFor(() => expect(client.getQueryState(['tracking-scripts'])?.status).toBe('success'))
    state.rows = state.rows.map(row => ({ ...row, enabled: true }))
    await client.invalidateQueries({ queryKey: ['tracking-scripts'] })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    state.rows = state.rows.map(row => ({ ...row, enabled: false }))
    await client.invalidateQueries({ queryKey: ['tracking-scripts'] })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
  it('does not show the automatic popup before settings can be loaded', async () => {
    state.fail = true; const client = mount()
    await waitFor(() => expect(client.getQueryState(['tracking-scripts'])?.status).toBe('error'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('opens as a non-blocking bottom panel', async () => {
    state.rows = state.rows.map(row => ({ ...row, enabled: true }))
    mount()
    const dialog = await screen.findByRole('dialog')
    expect(dialog).not.toHaveAttribute('aria-modal')
    expect(document.body.style.overflow).not.toBe('hidden')
    expect(document.querySelector('.cookie-dock')).not.toBeNull()
    expect(document.querySelector('.cookie-backdrop')).toBeNull()
  })
})
