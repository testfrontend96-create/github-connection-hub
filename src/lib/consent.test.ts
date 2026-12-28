import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONSENT_DEFAULTS_SCRIPT } from './headScripts'

const gtag = vi.fn()

describe('Browser opt-outs and regional tracking without automatic prompts', () => {
  beforeEach(() => {
    vi.resetModules(); localStorage.clear(); gtag.mockClear()
    Object.assign(window, { consentAskEverywhere: false, doNotTrack: undefined, gtag })
    vi.stubGlobal('navigator', { globalPrivacyControl: false, doNotTrack: 'unspecified' })
  })
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })
  function region(country: string, host = location.hostname) {
    const fetch = vi.fn(async () => ({ ok: true, text: async () => `h=${host}\nloc=${country}\n` }))
    vi.stubGlobal('fetch', fetch)
    return fetch
  }
  it('allows enabled optional tracking in the US without asking', async () => {
    region('US')
    const { canTrack, needsAnswer } = await import('./consent')
    expect(CONSENT_DEFAULTS_SCRIPT).toContain('window.consentAskEverywhere = false;')
    expect(await canTrack('analytics')).toBe(true)
    expect(await canTrack('advertising')).toBe(true)
    expect(await needsAnswer(['analytics', 'advertising'])).toBe(false)
    expect(gtag).toHaveBeenCalledWith('consent', 'update', { analytics_storage: 'granted' })
  })
  it.each(['DE', 'GB', 'CA', 'XX', 'T1'])('blocks unanswered optional tracking in %s without a popup', async country => {
    region(country)
    const { canTrack, needsAnswer } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
    expect(await needsAnswer(['analytics', 'advertising'])).toBe(false)
  })
  it('fails closed when location cannot be established', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unavailable')))
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
  })
  it('does not trust a proxy location', async () => {
    region('US', 'proxy.example.org')
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
  })
  it('keeps manual analytics and advertising choices independent', async () => {
    region('DE')
    const { canTrack, saveChoices } = await import('./consent')
    saveChoices({ analytics: 'granted', advertising: 'denied' })
    expect(await canTrack('analytics')).toBe(true)
    expect(await canTrack('advertising')).toBe(false)
    saveChoices({ analytics: 'denied' })
    expect(await canTrack('analytics')).toBe(false)
  })
  it('respects a saved refusal even in the US', async () => {
    region('US')
    const { canTrack, saveChoices } = await import('./consent')
    saveChoices({ analytics: 'denied', advertising: 'denied' })
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
  })
  it('does not treat an expired acceptance as permission in a consent region', async () => {
    region('DE')
    localStorage.setItem('cookie_consent_analytics', JSON.stringify({ choice: 'granted', at: Date.now() - 366 * 86400000 }))
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
  })
  it.each([
    { globalPrivacyControl: true }, { doNotTrack: '1' }, { doNotTrack: 'yes' }, { msDoNotTrack: '1' },
  ])('browser signal %j overrides old and new acceptance and denies Google signals', async signal => {
    const fetch = region('US'); vi.stubGlobal('navigator', signal)
    for (const purpose of ['analytics', 'advertising']) localStorage.setItem(`cookie_consent_${purpose}`, JSON.stringify({ choice: 'granted', at: Date.now() }))
    const { canTrack, saveChoices, readChoice, needsAnswer } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
    saveChoices({ analytics: 'granted', advertising: 'granted' })
    expect(readChoice('analytics')).toBe('denied')
    expect(JSON.parse(localStorage.getItem('cookie_consent_advertising')!).choice).toBe('denied')
    expect(await needsAnswer(['analytics', 'advertising'])).toBe(false)
    expect(fetch).not.toHaveBeenCalled()
    expect(gtag).toHaveBeenCalledWith('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
    const dataLayer: IArguments[] = []
    new Function('window', 'navigator', 'localStorage', 'dataLayer', CONSENT_DEFAULTS_SCRIPT)(window, navigator, localStorage, dataLayer)
    const updates = dataLayer.map(args => Array.from(args)).filter(args => args[1] === 'update')
    expect(updates).toEqual([
      ['consent', 'update', { analytics_storage: 'denied' }],
      ['consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }],
    ])
    expect(Array.from(dataLayer[0]!)[2]).toEqual({ analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
  })
  it('honors the legacy window Do Not Track setting', async () => {
    Object.assign(window, { doNotTrack: '1' })
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
    expect(await canTrack('advertising')).toBe(false)
  })
  it('rechecks a browser opt-out that arrives during location lookup', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      vi.stubGlobal('navigator', { doNotTrack: '1' })
      return { ok: true, text: async () => `h=${location.hostname}\nloc=US\n` }
    }))
    const { canTrack } = await import('./consent')
    expect(await canTrack('analytics')).toBe(false)
  })
})
