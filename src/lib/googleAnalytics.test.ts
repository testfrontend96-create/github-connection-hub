import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ allowed: false, listener: undefined as (() => void) | undefined }))
vi.mock('./consent', () => ({ canTrack: async () => state.allowed, onConsentChange: (fn: () => void) => {
  state.listener = fn; return () => { state.listener = undefined }
} }))
import { startGoogleAnalytics } from './googleAnalytics'
describe('Google page views with strict consent', () => {
  let stop: (() => void) | undefined
  const reload = vi.fn()
  beforeEach(() => {
    state.allowed = false; reload.mockClear()
    vi.stubEnv('VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY', 'G-CONSENT-TEST')
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '', reload })
    Object.assign(window, { gtag: vi.fn() })
  })
  afterEach(() => {
    stop?.(); stop = undefined
    document.querySelectorAll('script[src*="/gtag/js"]').forEach(script => script.remove())
    document.documentElement.removeAttribute('data-advertising-reload')
    vi.unstubAllGlobals(); vi.unstubAllEnvs()
  })
  it('loads only after acceptance, once, and stops on withdrawal', async () => {
    stop = startGoogleAnalytics(); await Promise.resolve()
    expect(document.querySelector('script[src*="/gtag/js"]')).toBeNull()
    state.allowed = true; state.listener?.(); await Promise.resolve()
    expect(document.querySelectorAll('script[src*="/gtag/js"]')).toHaveLength(1)
    state.listener?.(); await Promise.resolve()
    expect(document.querySelectorAll('script[src*="/gtag/js"]')).toHaveLength(1)
    state.allowed = false; state.listener?.(); await Promise.resolve()
    expect(reload).toHaveBeenCalledTimes(1)
  })
  it('uses a newly supplied measurement ID', async () => {
    state.allowed = true
    stop = startGoogleAnalytics('G-NEW-TEST')
    await Promise.resolve()
    expect(document.querySelector('script[src*="/gtag/js"]')?.getAttribute('src')).toContain('id=G-NEW-TEST')
  })
  it('never loads after its pending consent check is cancelled', async () => {
    state.allowed = true; stop = startGoogleAnalytics(); stop()
    await Promise.resolve()
    expect(document.querySelector('script[src*="/gtag/js"]')).toBeNull()
  })
})