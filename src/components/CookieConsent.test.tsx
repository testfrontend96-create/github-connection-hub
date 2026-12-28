import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
const state = vi.hoisted(() => ({ allowed: false, optOut: false }))
vi.mock('../lib/consent', () => ({
  browserOptOut: () => state.optOut,
  canTrack: async () => state.allowed && !state.optOut,
  saveChoices: vi.fn(),
}))
import { saveChoices } from '../lib/consent'
import CookieConsent from './CookieConsent'

describe('Manual privacy settings without automatic popups', () => {
  beforeEach(() => { state.allowed = false; state.optOut = false; vi.clearAllMocks() })
  afterEach(cleanup)
  it.each([false, true])('never automatically opens when regional tracking permission is %s', allowed => {
    state.allowed = allowed
    render(<CookieConsent />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cookie settings' })).toBeInTheDocument()
  })
  it('allows a visitor to manually accept or reject the separate purposes', async () => {
    render(<CookieConsent />)
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).not.toHaveAttribute('aria-modal')
    expect(document.body.style.overflow).not.toBe('hidden')
    expect(document.querySelector('.cookie-dock')).not.toBeNull()
    const analytics = screen.getByRole('checkbox', { name: 'Analytics, provided by Lovable and Google' })
    const advertising = screen.getByRole('checkbox', { name: 'Advertising, provided by Hyros and Yespo' })
    expect(analytics).not.toBeChecked(); expect(advertising).not.toBeChecked()
    fireEvent.click(analytics)
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }))
    expect(saveChoices).toHaveBeenCalledWith({ analytics: 'granted', advertising: 'denied' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
  it('shows effective regional permission in manual settings', async () => {
    state.allowed = true; render(<CookieConsent />)
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
    expect(await screen.findByRole('checkbox', { name: 'Analytics, provided by Lovable and Google' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Advertising, provided by Hyros and Yespo' })).toBeChecked()
  })
  it('locks both purposes off when the browser opts out', async () => {
    state.allowed = true; state.optOut = true; render(<CookieConsent />)
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
    const analytics = await screen.findByRole('checkbox', { name: 'Analytics, provided by Lovable and Google' })
    const advertising = screen.getByRole('checkbox', { name: 'Advertising, provided by Hyros and Yespo' })
    expect(analytics).toBeDisabled(); expect(analytics).not.toBeChecked()
    expect(advertising).toBeDisabled(); expect(advertising).not.toBeChecked()
    expect(screen.getByText('Your browser’s privacy signal applies. Analytics and advertising consent are off.')).toBeInTheDocument()
  })
})
