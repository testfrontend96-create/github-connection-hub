import { describe, expect, it } from 'bun:test'
import { googleAnalyticsConfig, googleAnalyticsPublicHost } from '../src/lib/googleAnalytics'

describe('Google page-view-only setup', () => {
  it('keeps testing visits out of Google Analytics', () => {
    for (const host of ['localhost', 'id-preview--123.lovable.app', 'id-preview-6--123.lovable.app', 'id-preview-abcdef--123.lovable.app', 'preview--example.lovable.app', 'live--123.workspace.lovable.app'])
      expect(googleAnalyticsPublicHost(host)).toBe(false)
    expect(googleAnalyticsPublicHost('www.biohackers.world')).toBe(true)
    expect(googleAnalyticsPublicHost('biohacking-hub.lovable.app')).toBe(true)
  })
  it('does not opt into Google advertising features or suppress automatic page views', () => {
    expect(googleAnalyticsConfig()).toEqual({ allow_google_signals: false, allow_ad_personalization_signals: false })
    expect('send_page_view' in googleAnalyticsConfig()).toBe(false)
  })
})

describe('analytics consent', () => {
  it('keeps Google off after rejection and respects the browser privacy signal', async () => {
    const values = new Map<string, string>()
    const events = new EventTarget()
    Object.assign(globalThis, {
      window: { consentAskEverywhere: true, gtag: () => {}, dispatchEvent: events.dispatchEvent.bind(events) },
      navigator: { globalPrivacyControl: false },
      localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) },
    })
    const { canTrack, saveChoices } = await import('../src/lib/consent')
    expect(await canTrack('analytics')).toBe(false)
    saveChoices({ analytics: 'granted' })
    expect(await canTrack('analytics')).toBe(true)
    saveChoices({ analytics: 'denied' })
    expect(await canTrack('analytics')).toBe(false)
    saveChoices({ analytics: 'granted' })
    Object.assign(navigator, { globalPrivacyControl: true })
    expect(await canTrack('analytics')).toBe(false)
  })
})
