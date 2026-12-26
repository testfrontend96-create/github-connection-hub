import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONSENT_DEFAULTS_SCRIPT } from './headScripts'

describe('Explicit tracking permission everywhere', () => {
  beforeEach(() => {
    vi.resetModules(); localStorage.clear()
    Object.assign(window, { consentAskEverywhere: true })
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })
  it('denies both optional purposes before any answer without looking up geography', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const { canTrack, needsAnswer } = await import('./consent')
    expect(CONSENT_DEFAULTS_SCRIPT).toContain('window.consentAskEverywhere = true;')
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
    expect(await needsAnswer(['analytics', 'advertising'])).toBe(true)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('keeps analytics and advertising independent and respects rejection', async () => {
    const { canTrack, saveChoices } = await import('./consent')
    saveChoices({ analytics: 'granted', advertising: 'denied' })
    expect(await canTrack('analytics')).toBe(true)
    expect(await canTrack('advertising')).toBe(false)
    saveChoices({ analytics: 'denied' })
    expect(await canTrack('analytics')).toBe(false)
  })
  it('does not treat an expired acceptance as permission', async () => {
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'granted', at: Date.now() - 366 * 86400000 }))
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
  })
  it('lets a browser privacy signal override acceptance', async () => {
    vi.stubGlobal('navigator', { globalPrivacyControl: true })
    const { canTrack, saveChoices, needsAnswer } = await import('./consent')
    saveChoices({ analytics: 'granted', advertising: 'granted' })
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
    expect(await needsAnswer(['analytics', 'advertising'])).toBe(false)
  })
})