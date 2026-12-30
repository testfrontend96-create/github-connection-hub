import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ rows: [] as { provider: string; enabled: boolean; container: string }[], error: null as object | null, starts: [vi.fn(), vi.fn(), vi.fn(), vi.fn()], stops: [vi.fn(), vi.fn(), vi.fn(), vi.fn()] }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ order: async () => ({ data: state.rows, error: state.error }) }) }) } }))
vi.mock('./googleAnalytics', () => ({ googleAnalyticsPublicHost: (host: string) => host === 'www.biohackers.world', googleAnalyticsContainer: () => 'G-DEFAULT', startGoogleAnalytics: (container: string) => { state.starts[0]!(container); return state.stops[0]! } }))
vi.mock('./googleTagManager', () => ({ GTM_CONTAINER_ID: 'GTM-DEFAULT', startGoogleTagManager: (container: string) => { state.starts[1]!(container); return state.stops[1]! } }))
vi.mock('./hyros', () => ({ HYROS_ACCOUNT_ID: '222443', startHyros: (container: string) => { state.starts[2]!(container); return state.stops[2]! } }))
vi.mock('./yespo', () => ({ YESPO_SCRIPT_ID: 'YESPO-DEFAULT', startYespo: (container: string) => { state.starts[3]!(container); return state.stops[3]! } }))
import { startInstalledTracking, TRACKING_SCRIPTS } from './trackingScripts'
describe('website-wide tracking switches', () => {
  let stop: (() => void) | undefined
  beforeEach(() => {
    vi.useFakeTimers(); state.error = null
    state.rows = TRACKING_SCRIPTS.map(([provider]) => ({ provider, enabled: true, container: `${provider}-container` }))
    state.starts.forEach(fn => fn.mockClear()); state.stops.forEach(fn => fn.mockClear())
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '' })
  })
  afterEach(() => { stop?.(); stop = undefined; vi.useRealTimers(); vi.unstubAllGlobals() })
  it.each(TRACKING_SCRIPTS.map(([provider], index) => [provider, index] as const))('disables %s independently and enables it on refresh', async (provider, index) => {
    state.rows = state.rows.map(row => ({ ...row, enabled: row.provider !== provider }))
    stop = startInstalledTracking(); await vi.advanceTimersByTimeAsync(0)
    state.starts.forEach((fn, n) => expect(fn).toHaveBeenCalledTimes(n === index ? 0 : 1))
    state.rows = state.rows.map(row => ({ ...row, enabled: true }))
    await vi.advanceTimersByTimeAsync(60_000)
    state.starts.forEach(fn => expect(fn).toHaveBeenCalledTimes(1))
    state.rows = state.rows.map(row => ({ ...row, enabled: row.provider !== provider }))
    await vi.advanceTimersByTimeAsync(60_000)
    expect(state.stops[index]).toHaveBeenCalledTimes(1)
  })
  it('passes saved containers and restarts only the changed provider', async () => {
    stop = startInstalledTracking(); await vi.advanceTimersByTimeAsync(0)
    expect(state.starts[0]).toHaveBeenCalledWith('google_analytics-container')
    expect(state.starts[1]).toHaveBeenCalledWith('gtm-container')
    expect(state.starts[2]).toHaveBeenCalledWith('hyros-container')
    expect(state.starts[3]).toHaveBeenCalledWith('yespo-container')
    state.starts.forEach(fn => fn.mockClear()); state.stops.forEach(fn => fn.mockClear())
    state.rows = state.rows.map(row => row.provider === 'gtm' ? { ...row, container: 'GTM-NEW123' } : row)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(state.stops[1]).toHaveBeenCalledTimes(1)
    expect(state.starts[1]).toHaveBeenCalledWith('GTM-NEW123')
    expect(state.stops[0]).not.toHaveBeenCalled()
    expect(state.stops[2]).not.toHaveBeenCalled()
    expect(state.stops[3]).not.toHaveBeenCalled()
  })
  it('does not install any script if settings fail or are missing', async () => {
    state.error = {}; stop = startInstalledTracking(); await vi.advanceTimersByTimeAsync(0)
    state.starts.forEach(fn => expect(fn).not.toHaveBeenCalled())
    state.error = null; state.rows = []; await vi.advanceTimersByTimeAsync(60_000)
    state.starts.forEach(fn => expect(fn).not.toHaveBeenCalled())
  })
  it('does not install after unmount during loading', async () => {
    stop = startInstalledTracking(); stop(); await vi.advanceTimersByTimeAsync(0)
    state.starts.forEach(fn => expect(fn).not.toHaveBeenCalled())
  })
  it('keeps an active visit unchanged when a later settings check fails', async () => {
    stop = startInstalledTracking(); await vi.advanceTimersByTimeAsync(0)
    state.error = {}; await vi.advanceTimersByTimeAsync(60_000)
    state.stops.forEach(fn => expect(fn).not.toHaveBeenCalled())
  })
  it('does not install in previews', async () => {
    vi.stubGlobal('location', { hostname: 'www.biohackers.world', search: '?preview=1' })
    stop = startInstalledTracking(); await vi.advanceTimersByTimeAsync(0)
    state.starts.forEach(fn => expect(fn).not.toHaveBeenCalled())
  })
})