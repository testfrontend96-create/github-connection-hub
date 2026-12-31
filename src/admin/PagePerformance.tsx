import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../integrations/supabase/client'
import { hubPath } from '../lib/hubAddress'
import { HISTORICAL, METRICS, PERFORMANCE_URL, changePercent, metricValue, percentage, type Metrics, type PerformanceRun } from './performanceData'
import { runBrowserBenchmark } from './performanceBenchmark'

const queryKey = ['page-performance-runs']
export function PerformanceComparison({ before, after }: { before: Metrics; after: Metrics }) {
  return <div className="adm-an-scroll"><table className="adm-an-table adm-perf-table"><thead><tr><th scope="col">Test / change</th>{METRICS.map(([key, label]) => <th scope="col" className="num" key={key}>{label}</th>)}</tr></thead><tbody>
    {(['Before', 'After', 'Change', 'Change %'] as const).map(row => <tr key={row}><th scope="row">{row}</th>{METRICS.map(([key, , unit]) => { const a = before[key], b = after[key], pct = changePercent(a, b); return <td key={key} className={`num${row === 'Change %' && pct !== null && pct !== 0 ? pct < 0 ? ' adm-perf-better' : ' adm-perf-worse' : ''}`}>{row === 'Before' ? metricValue(a, unit) : row === 'After' ? metricValue(b, unit) : row === 'Change %' ? percentage(pct) : a === null || b === null ? '—' : `${b > a ? '+' : ''}${metricValue(b - a, unit)}`}</td> })}</tr>)}
  </tbody></table></div>
}
export function PagePerformance() {
  const client = useQueryClient()
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile')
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
  const rows = [...completed, ...(history.data ?? [])].filter((item, index, all) => all.findIndex(other => other.id === item.id) === index).sort((a, b) => b.created_at.localeCompare(a.created_at))
  return <section className="adm-card adm-analytics adm-performance" aria-label="Page Performance">
    <div className="adm-card-head"><div><p>Homepage speed, image weight and loading stability. Saved checks are visible only to Admins.</p></div></div>
    <section className="adm-an-block" aria-label="Run benchmarks"><h3>Run a fresh benchmark</h3>
      <div className="adm-perf-actions"><div className="adm-seg" aria-label="Benchmark window size">{(['mobile', 'desktop'] as const).map(value => <button type="button" key={value} aria-pressed={screen === value} className={screen === value ? 'is-on' : ''} disabled={running} onClick={() => setScreen(value)}>{value === 'mobile' ? 'Phone-size window' : 'Desktop window'}</button>)}</div><button type="button" className="adm-pill" disabled={running} onClick={run}>{running ? 'Running benchmarks…' : 'Run benchmarks'}</button>{running && <button type="button" className="adm-pill" onClick={() => { active.current?.abort(); setStatus('Benchmark cancelled. Previous results are unchanged.') }}>Cancel benchmark</button>}</div>
      <p className="adm-hint">This checks the homepage on the address where you opened Admin, using your current browser, connection and cache. A narrow window is not a simulated phone or Slow 4G test. No Google score or real-user INP is invented.</p>
      <p className="adm-hint">For Google’s throttled mobile and desktop Lighthouse tests on the published Hub, <a href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(PERFORMANCE_URL)}`} target="_blank" rel="noopener noreferrer">Run Google PageSpeed Insights ↗</a>. Google results open separately and are not automatically saved here.</p>
      {status && <p role="status" className="adm-hint">{status}</p>}{error && <p role="alert" className="adm-err">{error}</p>}
      {save.isPending && <p role="status" className="adm-hint">Saving benchmark…</p>}{save.isError && <p role="alert" className="adm-err">{save.error.message} <button className="adm-pill" disabled={save.isPending} onClick={() => result && save.mutate(result)}>Retry saving</button></p>}
    </section>
    <section className="adm-an-block" aria-label="Recent browser benchmarks"><h3>Browser benchmark history</h3>
      {history.isPending && !rows.length && <p className="adm-hint">Loading saved benchmarks…</p>}
      {history.isError && <p className="adm-err" role="alert">{history.error.message} <button className="adm-pill" onClick={() => { void history.refetch() }}>Retry history</button></p>}
      {rows.length ? <><div className="adm-an-scroll" role="region" aria-label="Dated benchmark results" tabIndex={0}><table className="adm-an-table adm-perf-table"><thead><tr><th scope="col">Checked (Pacific Time)</th><th scope="col">Page</th><th scope="col" className="num">Width</th>{METRICS.map(([key, label]) => <th scope="col" key={key} className="num">{label}</th>)}</tr></thead><tbody>{rows.map(item => <tr key={item.id}><th scope="row">{new Date(item.created_at).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}</th><td>{item.url}</td><td className="num">{item.width}px</td>{METRICS.map(([key, , unit]) => <td className="num" key={key}>{metricValue(item.metrics[key], unit)}</td>)}</tr>)}</tbody></table></div><p className="adm-hint">Each completed check adds a dated row, newest first. Scroll sideways to see all metrics. Keep browser, connection and cache conditions alike. Blocking time is an estimate, not Lighthouse TBT; unavailable timings read Not measured.</p></> : !history.isPending && <p className="adm-hint">No browser benchmarks saved yet. The earlier lab measurements are below.</p>}
      {(history.data?.length ?? 0) >= historyLimit && <button type="button" className="adm-pill" disabled={history.isFetching} onClick={() => setHistoryLimit(value => value + 10)}>Load older benchmarks</button>}
    </section>
    <section className="adm-an-block" aria-label="Earlier lab comparisons"><h3>Earlier lab tests · December 30, 2026 (Pacific Time)</h3><p className="adm-hint">{PERFORMANCE_URL}. Two earlier single-run checks; these precede the latest startup-data changes. Mobile: 390 × 844, Slow 4G (~1.6 Mbps), 150 ms latency, 4× CPU slowdown. Desktop: 1280 × 800, unthrottled. Not a Lighthouse score or Google’s 28-day real-user assessment.</p>
      <div className="adm-seg" aria-label="Earlier test device">{(['mobile', 'desktop'] as const).map(value => <button type="button" key={value} aria-pressed={device === value} className={device === value ? 'is-on' : ''} onClick={() => setDevice(value)}>{value === 'mobile' ? 'Mobile lab test' : 'Desktop lab test'}</button>)}</div>
      <PerformanceComparison before={HISTORICAL[device].before} after={HISTORICAL[device].after} />
      <p className="adm-hint">Negative percentages mean improvement; positive percentages mean an increase. Server response varied sharply between runs, so these changes are observations, not proof of a sustained improvement.</p>
      <p className="adm-hint">Google’s good Core Web Vitals thresholds: LCP ≤ 2,500 ms, CLS ≤ 0.1, INP ≤ 200 ms, assessed at the 75th percentile of real visits. A single browser check cannot establish a Core Web Vitals pass.</p>
    </section>
  </section>
}
