import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GTM_CONTAINER_ID, startGoogleTagManager } from './googleTagManager'

const consent = vi.hoisted(() => ({ allowed: false, listener: undefined as (() => void) | undefined }))
vi.mock('./consent', () => ({
  canTrack: vi.fn(async () => consent.allowed),
  onConsentChange: vi.fn((listener: () => void) => {
    consent.listener = listener
    return () => { consent.listener = undefined }
  }),
}))

describe('Tag Manager installation', () => {
  let stop: (() => void) | undefined
  beforeEach(() => {
    consent.allowed = false
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '' })
    Object.assign(window, { dataLayer: [['consent', 'default', { analytics_storage: 'denied' }]] })
  })
  afterEach(() => {
    stop?.()
    document.getElementById('hub-gtm')?.remove()
    vi.unstubAllGlobals()
  })
  it('waits for analytics permission and installs the requested container exactly once', async () => {
    stop = startGoogleTagManager()
    await Promise.resolve()
    expect(document.getElementById('hub-gtm')).toBeNull()
    consent.allowed = true
    consent.listener?.()
    await Promise.resolve()
    expect(document.getElementById('hub-gtm')?.getAttribute('src')).toBe(`https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`)
    consent.listener?.()
    await Promise.resolve()
    expect(document.querySelectorAll('#hub-gtm')).toHaveLength(1)
    const layer = (window as unknown as { dataLayer: unknown[] }).dataLayer
    expect(layer).toHaveLength(2)
    expect(layer[0]).toEqual(['consent', 'default', { analytics_storage: 'denied' }])
    expect(layer[1]).toMatchObject({ event: 'gtm.js' })
    expect(document.querySelector('script[src*="/gtag/js"]')).toBeNull()
  })
  it.each(['localhost', 'id-preview--123.lovable.app'])('does not load on %s', async (hostname) => {
    vi.stubGlobal('location', { hostname, search: '' })
    consent.allowed = true
    stop = startGoogleTagManager()
    await Promise.resolve()
    expect(document.getElementById('hub-gtm')).toBeNull()
  })
  it('excludes editorial previews even on the public host', async () => {
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '?preview=1' })
    consent.allowed = true
    stop = startGoogleTagManager()
    await Promise.resolve()
    expect(document.getElementById('hub-gtm')).toBeNull()
  })
  it('does not start after the public layout unmounts during a consent check', async () => {
    consent.allowed = true
    stop = startGoogleTagManager()
    stop()
    await Promise.resolve()
    expect(document.getElementById('hub-gtm')).toBeNull()
  })
})