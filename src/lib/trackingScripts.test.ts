import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const state = vi.hoisted(() => ({ rows: [] as { provider: string; enabled: boolean }[], error: null as object | null, starts: [vi.fn(), vi.fn(), vi.fn(), vi.fn()], stops: [vi.fn(), vi.fn(), vi.fn(), vi.fn()] }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ order: async () => ({ data: state.rows, error: state.error }) }) }) } }))
vi.mock('./googleAnalytics', () => ({ googleAnalyticsPublicHost: (host: string) => host === 'www.biohackers.world', startGoogleAnalytics: () => { state.starts[0]!(); return state.stops[0]! } }))
vi.mock('./googleTagManager', () => ({ startGoogleTagManager: () => { state.starts[1]!(); return state.stops[1]! } }))
vi.mock('./hyros', () => ({ startHyros: () => { state.starts[2]!(); return state.stops[2]! } }))
vi.mock('./yespo', () => ({ startYespo: () => { state.starts[3]!(); return state.stops[3]! } }))
import { startInstalledTracking, TRACKING_SCRIPTS } from './trackingScripts'
describe('website-wide tracking switches', () => {
  let stop: (() => void) | undefined
  beforeEach(() => {
    vi.useFakeTimers(); state.error = null
    state.rows = TRACKING_SCRIPTS.map(([provider]) => ({ provider, enabled: true }))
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