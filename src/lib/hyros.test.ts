import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hyrosScriptUrl, startHyros } from './hyros'

const consent = vi.hoisted(() => ({ choice: null as string | null, allowed: false, listener: undefined as (() => void) | undefined }))
vi.mock('./consent', () => ({
  readChoice: vi.fn(() => consent.choice),
  canTrack: vi.fn(async () => consent.allowed),
  onConsentChange: vi.fn((listener: () => void) => {
    consent.listener = listener
    return () => { consent.listener = undefined }
  }),
}))

describe('Hyros advertising permission', () => {
  let stop: (() => void) | undefined
  const reload = vi.fn()
  beforeEach(() => {
    consent.choice = null
    consent.allowed = false
    reload.mockClear()
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '' })
    vi.spyOn(window, 'location', 'get').mockReturnValue({ hostname: 'www.biohackers.world', search: '', reload } as unknown as Location)
  })
  afterEach(() => {
    stop?.()
    stop = undefined
    document.getElementById('hub-hyros')?.remove()
    document.documentElement.removeAttribute('data-advertising-reload')
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('loads with regional advertising permission when no opt-out applies', async () => {
    consent.allowed = true
    stop = startHyros()
    await Promise.resolve()
    expect(document.getElementById('hub-hyros')).not.toBeNull()
  })
  it('loads once after explicit acceptance and stops the running document on withdrawal', async () => {
    stop = startHyros()
    consent.choice = 'granted'
    consent.allowed = true
    consent.listener?.()
    await Promise.resolve()
    expect(document.getElementById('hub-hyros')?.getAttribute('src')).toBe(hyrosScriptUrl(document.URL))
    consent.listener?.()
    await Promise.resolve()
    expect(document.querySelectorAll('#hub-hyros')).toHaveLength(1)
    consent.choice = 'denied'
    consent.listener?.()
    expect(reload).toHaveBeenCalledTimes(1)
    consent.listener?.()
    expect(reload).toHaveBeenCalledTimes(1)
  })
  it('does not load when advertising is rejected or blocked by the browser privacy signal', async () => {
    consent.choice = 'denied'
    consent.allowed = false
    stop = startHyros()
    await Promise.resolve()
    expect(document.getElementById('hub-hyros')).toBeNull()
  })
  it.each(['localhost', 'id-preview--123.lovable.app'])('excludes %s', async (hostname) => {
    vi.stubGlobal('location', { hostname, search: '' })
    consent.choice = 'granted'
    consent.allowed = true
    stop = startHyros()
    await Promise.resolve()
    expect(document.getElementById('hub-hyros')).toBeNull()
  })
  it('cancels a pending load when leaving public pages', async () => {
    consent.choice = 'granted'
    consent.allowed = true
    stop = startHyros()
    stop()
    await Promise.resolve()
    expect(document.getElementById('hub-hyros')).toBeNull()
  })
  it('uses a newly supplied account ID', () => {
    const url = new URL(hyrosScriptUrl('https://www.biohackers.world/hub', '333555'))
    expect(url.origin).toBe('https://333555.t.hyros.com')
  })
  it('preserves the supplied endpoint and encodes the full page address exactly once', () => {
    const page = 'https://www.biohackers.world/hub/podcast?utm_source=test&x=a%20b'
    const url = new URL(hyrosScriptUrl(page))
    expect(url.origin).toBe('https://222443.t.hyros.com')
    expect(url.pathname).toBe('/v1/lst/universal-script')
    expect(url.searchParams.get('tag')).toBe('!clicked')
    expect(url.searchParams.get('ref_url')).toBe(page)
  })
})