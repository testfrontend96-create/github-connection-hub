import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startYespo, YESPO_SCRIPT_URL } from './yespo'
import { reloadAdvertisingPage } from './advertisingReload'

const consent = vi.hoisted(() => ({ choice: null as string | null, allowed: false, listener: undefined as (() => void) | undefined }))
vi.mock('./consent', () => ({
  readChoice: vi.fn(() => consent.choice),
  canTrack: vi.fn(async () => consent.allowed),
  onConsentChange: vi.fn((listener: () => void) => {
    consent.listener = listener
    return () => { consent.listener = undefined }
  }),
}))
type QueueWindow = { eS?: { (...args: unknown[]): void; q?: ArrayLike<ArrayLike<ArrayLike<string>>> } }

describe('Yespo marketing tracking', () => {
  let stop: (() => void) | undefined
  const reload = vi.fn()
  beforeEach(() => {
    consent.choice = null
    consent.allowed = false
    reload.mockClear()
    vi.spyOn(window, 'location', 'get').mockReturnValue({ hostname: 'www.biohackers.world', search: '', reload } as unknown as Location)
  })
  afterEach(() => {
    stop?.()
    stop = undefined
    document.getElementById('hub-yespo')?.remove()
    document.documentElement.removeAttribute('data-advertising-reload')
    delete (window as unknown as QueueWindow).eS
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('loads and initializes with regional advertising permission when no opt-out applies', async () => {
    consent.allowed = true
    stop = startYespo()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')).not.toBeNull()
    expect((window as unknown as QueueWindow).eS).toBeDefined()
  })
  it('loads the supplied script once and queues exactly one init in its supplied format', async () => {
    stop = startYespo()
    consent.choice = 'granted'
    consent.allowed = true
    consent.listener?.()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')?.getAttribute('src')).toBe(YESPO_SCRIPT_URL)
    const queue = (window as unknown as QueueWindow).eS?.q
    expect(queue?.length).toBe(1)
    expect(queue?.[0]?.[0]?.[0]).toBe('init')
    consent.listener?.()
    await Promise.resolve()
    expect(document.querySelectorAll('#hub-yespo')).toHaveLength(1)
    expect(queue?.length).toBe(1)
  })
  it('preserves an existing Yespo function instead of overwriting it', async () => {
    const existing = vi.fn()
    ;(window as unknown as QueueWindow).eS = existing
    consent.choice = 'granted'
    consent.allowed = true
    stop = startYespo()
    await Promise.resolve()
    expect((window as unknown as QueueWindow).eS).toBe(existing)
    expect(existing).toHaveBeenCalledExactlyOnceWith('init')
  })
  it('uses a newly supplied script ID', async () => {
    consent.allowed = true
    stop = startYespo('NEWSCRIPT123')
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')?.getAttribute('src')).toBe('https://statics.yespo.io/scripts/NEWSCRIPT123.js')
  })
  it('blocks rejected advertising and privacy-signal denials', async () => {
    consent.choice = 'denied'
    consent.allowed = false
    stop = startYespo()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')).toBeNull()
  })
  it.each(['localhost', 'id-preview--123.lovable.app'])('excludes %s', async hostname => {
    vi.stubGlobal('location', { hostname, search: '' })
    consent.choice = 'granted'
    consent.allowed = true
    stop = startYespo()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')).toBeNull()
  })
  it('excludes editorial previews', async () => {
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '?preview=1' })
    consent.choice = 'granted'
    consent.allowed = true
    stop = startYespo()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')).toBeNull()
  })
  it('cancels pending work when the public layout is left', async () => {
    consent.choice = 'granted'
    consent.allowed = true
    stop = startYespo()
    stop()
    await Promise.resolve()
    expect(document.getElementById('hub-yespo')).toBeNull()
  })
  it('shares one document reload with other advertising tools on withdrawal', async () => {
    consent.choice = 'granted'
    consent.allowed = true
    stop = startYespo()
    await Promise.resolve()
    consent.choice = 'denied'
    reloadAdvertisingPage()
    consent.listener?.()
    expect(reload).toHaveBeenCalledTimes(1)
  })
})