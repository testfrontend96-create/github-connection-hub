import type { Metrics } from './performanceData'

/** A visible, same-origin page. No synthetic Lighthouse score or simulated throttling. */
export function runBrowserBenchmark(target: Window, url: string, signal: AbortSignal): Promise<{ url: string; width: number; metrics: Metrics }> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>
    let poll: ReturnType<typeof setInterval>
    const observers: PerformanceObserver[] = []
    const finish = () => {
      clearTimeout(timer); clearInterval(poll)
      observers.forEach(observer => observer.disconnect())
      signal.removeEventListener('abort', abort)
      target.close()
    }
    const fail = (message: string) => { finish(); reject(new Error(message)) }
    const abort = () => fail('Benchmark cancelled. Previous results are unchanged.')
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) { abort(); return }
    const started = Date.now()
    target.location.href = url
    poll = setInterval(() => {
      if (target.closed) { fail('The test window was closed. Keep it open and try again.'); return }
      if (Date.now() - started > 60000) { fail('The test page did not finish loading. Please try again.'); return }
      try {
        if (target.location.href === 'about:blank' || target.document.readyState !== 'complete') return
        if (target.location.origin !== window.location.origin) { fail('The page changed to another website. Run this check from the Hub address.'); return }
        const nav = target.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
        if (!nav || !nav.loadEventEnd) return
        clearInterval(poll)
        const observed = target as Window & { PerformanceObserver: typeof PerformanceObserver }
        const supported = observed.PerformanceObserver?.supportedEntryTypes ?? []
        const tasks: PerformanceEntry[] = []
        let lcp: number | null = null
        let cls: number | null = supported.includes('layout-shift') ? 0 : null
        // CLS is the largest session window (<=5 seconds, <=1 second between shifts).
        let session = 0, sessionStart = 0, lastShift = 0
        const consume = (type: string, entries: PerformanceEntry[]) => {
          for (const entry of entries) {
            if (type === 'largest-contentful-paint') lcp = entry.startTime
            if (type === 'longtask') tasks.push(entry)
            if (type === 'layout-shift') {
              const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean }
              if (shift.hadRecentInput) continue
              if (!sessionStart || entry.startTime - lastShift > 1000 || entry.startTime - sessionStart > 5000) { session = 0; sessionStart = entry.startTime }
              session += shift.value; lastShift = entry.startTime; cls = Math.max(cls ?? 0, session)
            }
          }
        }
        for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
          if (!supported.includes(type)) continue
          const observer = new observed.PerformanceObserver(list => consume(type, list.getEntries()))
          observer.observe({ type, buffered: true }); observers.push(observer)
        }
        // Fixed sample window after load, including late images and startup work.
        timer = setTimeout(() => {
          try {
            if (target.closed) { fail('The test window was closed before the check finished.'); return }
            observers.forEach((observer, i) => consume(['largest-contentful-paint', 'layout-shift', 'longtask'].filter(type => supported.includes(type))[i] ?? '', observer.takeRecords()))
            const resources = target.performance.getEntriesByType('resource') as PerformanceResourceTiming[]
            const images = Array.from(target.document.images)
            const hasTaskData = supported.includes('longtask')
            const metrics: Metrics = {
              ttfb: Math.round(nav.responseStart - nav.requestStart),
              fcp: target.performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
              lcp, cls,
              tbt: hasTaskData ? Math.round(tasks.reduce((sum, entry) => sum + Math.max(0, entry.duration - 50), 0)) : null,
              longTasks: hasTaskData ? tasks.length : null,
              worstTask: hasTaskData ? Math.round(Math.max(0, ...tasks.map(entry => entry.duration))) : null,
              interaction: null,
              oversized: images.filter(image => { const width = image.getBoundingClientRect().width; return width > 0 && image.naturalWidth > 600 && image.naturalWidth > width * 2.2 }).length,
              // Cross-origin resources without Timing-Allow-Origin are unavailable, not zero.
              jsKB: null,
            }
            const scripts = resources.filter(entry => entry.initiatorType === 'script' || /\.js(?:\?|$)/.test(entry.name))
            if (scripts.length && scripts.every(entry => entry.decodedBodySize > 0)) metrics.jsKB = scripts.reduce((sum, entry) => sum + entry.decodedBodySize, 0) / 1024
            const result = { url: target.location.origin + target.location.pathname, width: target.innerWidth, metrics }
            finish(); resolve(result)
          } catch { fail('Unable to read the test page. Please try again.') }
        }, 10000)
      } catch { fail('Unable to read the test page. Run this check from the Hub address.') }
    }, 250)
  })
}
