import { afterEach, describe, expect, it, vi } from 'vitest'
import { runBrowserBenchmark } from './performanceBenchmark'
const target = () => ({ location: { href: 'about:blank', origin: window.location.origin, pathname: '/' }, closed: false, close: vi.fn(), document: { readyState: 'complete', images: [] }, innerWidth: 390, performance: { getEntriesByType: vi.fn((type: string) => type === 'navigation' ? [{ loadEventEnd: 500, responseStart: 200, requestStart: 100 }] : []), getEntriesByName: vi.fn(() => [{ startTime: 150 }]) }, PerformanceObserver: { supportedEntryTypes: [] } })
describe('browser benchmark measurement', () => {
  afterEach(() => vi.useRealTimers())
  it('records actual width and timings, leaving unsupported measurements unavailable', async () => {
    vi.useFakeTimers(); const page = target()
    const result = runBrowserBenchmark(page as unknown as Window, `${window.location.origin}/`, new AbortController().signal)
    await vi.advanceTimersByTimeAsync(10500)
    expect(await result).toMatchObject({ width: 390, metrics: { ttfb: 100, fcp: 150, lcp: null, cls: null, tbt: null, longTasks: null, interaction: null, jsKB: null } })
    expect(page.close).toHaveBeenCalledTimes(1)
  })
  it('rejects a closed test window and clears timers', async () => {
    vi.useFakeTimers(); const page = target(); page.closed = true
    const result = runBrowserBenchmark(page as unknown as Window, `${window.location.origin}/`, new AbortController().signal)
    const assertion = expect(result).rejects.toThrow('test window was closed')
    await vi.advanceTimersByTimeAsync(250); await assertion
    expect(vi.getTimerCount()).toBe(0)
  })
  it('cancels without producing measurements', async () => {
    vi.useFakeTimers(); const page = target(); const abort = new AbortController()
    const result = runBrowserBenchmark(page as unknown as Window, `${window.location.origin}/`, abort.signal)
    const assertion = expect(result).rejects.toThrow('Benchmark cancelled')
    abort.abort(); await assertion
    expect(vi.getTimerCount()).toBe(0)
    expect(page.close).toHaveBeenCalledTimes(1)
  })
})
