import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../integrations/supabase/client'
import { hubPath } from '../lib/hubAddress'
import { METRICS, PERFORMANCE_URL, combinePerformanceRuns, lcpChanges, metricValue, percentage, performanceDate, type PerformanceRun } from './performanceData'
import { runBrowserBenchmark } from './performanceBenchmark'

const queryKey = ['page-performance-runs']
function changeClass(value: number | null): string {
  return value === null || value === 0 ? '' : value < 0 ? ' adm-perf-better' : ' adm-perf-worse'
}
export function PagePerformance() {
  const client = useQueryClient()
  const [screen, setScreen] = useState<'mobile' | 'desktop'>('mobile')
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<PerformanceRun | null>(null)
  const [completed, setCompleted] = useState<PerformanceRun[]>([])
  const [historyLimit, setHistoryLimit] = useState(10)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const history = useQuery({ queryKey: [...queryKey, historyLimit], queryFn: async () => {
    const { data, error } = await supabase.from('page_performance_runs').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(historyLimit)
    if (error) throw new Error('Unable to load saved benchmarks. Please retry.')
    return (data ?? []) as unknown as PerformanceRun[]
  } })
  const save = useMutation({ mutationFn: async (run: PerformanceRun) => {
    const { error } = await supabase.from('page_performance_runs').insert({ id: run.id, url: run.url, width: run.width, metrics: JSON.parse(JSON.stringify(run.metrics)) })
    if (error) throw new Error('The check finished, but its results could not be saved. Retry saving below.')
  }, onSuccess: () => { void client.invalidateQueries({ queryKey }) } })
  const run = () => {
    if (active.current) return
    const popup = window.open('about:blank', '_blank', `popup,width=${screen === 'mobile' ? 390 : 1280},height=${screen === 'mobile' ? 844 : 1800}`)
    if (!popup) { setError('Allow pop-ups for this website, then try again.'); return }
    const controller = new AbortController(); active.current = controller
    setRunning(true); setError(''); setStatus('Testing the homepage in a new window. Keep it open and visible; results return here after loading plus 10 seconds.')
    const url = new URL(hubPath('/'), window.location.origin).href
    void runBrowserBenchmark(popup, url, controller.signal).then(data => {
      const next = { ...data, id: crypto.randomUUID(), created_at: new Date().toISOString() }
      setResult(next); setCompleted(items => [next, ...items]); setStatus('Benchmark complete.'); save.mutate(next)
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'The check failed. Please retry.') })
      .finally(() => { if (active.current === controller) active.current = null; setRunning(false) })
  }
  const saved = [...completed, ...(history.data ?? [])].filter((item, index, all) => all.findIndex(other => other.id === item.id) === index)
  const rows = combinePerformanceRuns(saved)
  const changes = lcpChanges(rows)
  return <section className="adm-card adm-analytics adm-performance" aria-label="Page Performance">
    <div className="adm-card-head"><div><p>Homepage speed, image weight and loading stability. Saved checks are visible only to Admins.</p></div></div>
    <p className="adm-hint"><strong>Public pages can use a short-lived content copy (cache) at the location serving the page, for up to 15 seconds. Published edits may take up to about 15 seconds to appear; this is an update window, not a 15-second page-loading delay. The first visit at a location, or after the copy expires, fetches fresh content and may be slower. Admin reads bypass this cache. Compare several runs: a cached result can be faster than a fresh fetch. This requires the cache update to be published; local preview has no edge cache.</strong></p>
    <section className="adm-an-block" aria-label="Run benchmarks"><h3>Run a fresh benchmark</h3>
      <div className="adm-perf-actions"><div className="adm-seg" aria-label="Benchmark window size">{(['mobile', 'desktop'] as const).map(value => <button type="button" key={value} aria-pressed={screen === value} className={screen === value ? 'is-on' : ''} disabled={running} onClick={() => setScreen(value)}>{value === 'mobile' ? 'Phone-size window' : 'Desktop window'}</button>)}</div><button type="button" className="adm-pill" disabled={running} onClick={run}>{running ? 'Running benchmarks…' : 'Run benchmarks'}</button>{running && <button type="button" className="adm-pill" onClick={() => { active.current?.abort(); setStatus('Benchmark cancelled. Previous results are unchanged.') }}>Cancel benchmark</button>}</div>
      <p className="adm-hint">This checks the homepage on the address where you opened Admin, using your current browser, connection and cache. A narrow window is not a simulated phone or Slow 4G test. No Google score or real-user INP is invented.</p>
      <p className="adm-hint">For Google’s throttled mobile and desktop Lighthouse tests on the published Hub, <a href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(PERFORMANCE_URL)}`} target="_blank" rel="noopener noreferrer">Run Google PageSpeed Insights ↗</a>. Google results open separately and are not automatically saved here.</p>
      {status && <p role="status" className="adm-hint">{status}</p>}{error && <p role="alert" className="adm-err">{error}</p>}
      {save.isPending && <p role="status" className="adm-hint">Saving benchmark…</p>}{save.isError && <p role="alert" className="adm-err">{save.error.message} <button className="adm-pill" disabled={save.isPending} onClick={() => result && save.mutate(result)}>Retry saving</button></p>}
    </section>
    <section className="adm-an-block" aria-label="Performance test history"><h3>Performance test history</h3>
      <p className="adm-hint">Earlier lab tests and browser benchmarks are in one table, newest first. <b>LCP change vs previous</b> compares the largest paint with the immediately earlier test on the same device; negative means faster. Lab and browser methods differ.</p>
      {history.isPending && <p className="adm-hint">Loading saved browser benchmarks…</p>}
      {history.isError && <p className="adm-err" role="alert">{history.error.message} <button className="adm-pill" onClick={() => { void history.refetch() }}>Retry history</button></p>}
      <div className="adm-an-scroll" role="region" aria-label="Dated performance results" tabIndex={0}><table className="adm-an-table adm-perf-table"><thead><tr><th scope="col">Checked (Pacific Time)</th><th scope="col">Test</th><th scope="col">Device</th><th scope="col">Page</th><th scope="col" className="num">Width</th>{METRICS.map(([key, label]) => <th scope="col" key={key} className="num">{label}</th>)}<th scope="col" className="num">LCP change vs previous</th></tr></thead><tbody>{rows.map(item => {
        const change = changes.get(item.id) ?? null
        return <tr key={item.id}><th scope="row">{performanceDate(item)}{item.source === 'lab' && <small>Time not recorded</small>}</th><td>{item.source === 'lab' ? 'Lab test' : 'Browser benchmark'}{item.phase && <small>{item.phase}</small>}</td><td>{item.device === 'mobile' ? 'Mobile' : 'Desktop'}</td><td>{item.url}</td><td className="num">{item.width}px</td>{METRICS.map(([key, , unit]) => <td className="num" key={key}>{metricValue(item.metrics[key], unit)}</td>)}<td className={`num${changeClass(change)}`}>{percentage(change)}</td></tr>
      })}</tbody></table></div>
      <p className="adm-hint">Each completed browser check adds a dated row. The two earlier lab checks per device are included. Scroll sideways to see all metrics. Blocking time is an estimate, not Lighthouse TBT; unavailable timings read Not measured.</p>
      <p className="adm-hint">Earlier lab tests: December 30, 2026. Mobile: 390 × 844, Slow 4G (~1.6 Mbps), 150 ms latency, 4× CPU slowdown. Desktop: 1280 × 800, unthrottled. These are not Lighthouse scores or Google’s 28-day real-user assessment.</p>
      <p className="adm-hint">Google’s good Core Web Vitals thresholds: LCP ≤ 2,500 ms, CLS ≤ 0.1, INP ≤ 200 ms, assessed at the 75th percentile of real visits. A single browser check cannot establish a Core Web Vitals pass.</p>
      {(history.data?.length ?? 0) >= historyLimit && <button type="button" className="adm-pill" disabled={history.isFetching} onClick={() => setHistoryLimit(value => value + 10)}>Load older benchmarks</button>}
    </section>
  </section>
}
