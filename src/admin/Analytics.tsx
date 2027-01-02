// Admin-only overview of the Hub's own visit records: views and time spent per page.
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { RefreshCw } from 'lucide-react'
import { useSearchParams } from '@/lib/hubRouter'
import { supabase } from '../integrations/supabase/client'
import { A, E, EP, H, KIND_LABEL, PR, T, faqs, instagram, social } from '../lib/data'
import { hubPath } from '../lib/hubAddress'
import { formatDuration } from '../lib/activeTime'
import { SOURCE_LABEL } from '../lib/trafficSource'
import { AdminSearch } from './AdminSearch'
import { I } from './icons'
import { formatTimeStatistic, formatViewStatistic } from './usageStats'
import { socialPlatformId } from '../lib/socialTracking'
import { combinedHubRows, type HubRow } from './hubAnalytics'
import { ANALYTICS_PERIODS, DEFAULT_ANALYTICS_SOURCE, analyticsSourceMatches, type AnalyticsSourceFilter, analyticsDate, analyticsHour, analyticsPage, analyticsPath, analyticsCreationDates, analyticsPageDate, analyticsMedianPageViewsPerDay, analyticsSectionKind, analyticsSectionLabel, analyticsSections, analyticsTitle, analyticsViewScale, analyticsChartForSection, analyticsTotalsForSection, sortAnalyticsPages, sortAnalyticsSources, type AnalyticsCreationRow, type AnalyticsData, type HubActivity, type HubActivityData } from './analyticsData'
import { BUILT_IN_CREATION_DATES } from './creationDates'

type VisitorStats = { visitors: number; sections: Record<string, number>; median_daily_visitors: number | null; section_median_daily_visitors: Record<string, number> }

const KNOWN: Record<string, Record<string, any>> = { article: A, episode: EP, entity: E, biohacker: H, topic: T, problem: PR }
const longTime = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m` : formatDuration(s)

let botSweep: Promise<void> | null = null

function SourceExplanations({ source, data }: { source: AnalyticsSourceFilter; data: AnalyticsData }) {
  return <>
    <div className="adm-an-source-note">
      <p className="adm-hint" style={{ visibility: source === 'people' ? 'visible' : 'hidden' }}>Known bots are hidden by default.</p>
      {Object.entries(SOURCE_LABEL).map(([key, label]) => <p key={key} className="adm-hint" style={{ visibility: source === key ? 'visible' : 'hidden' }}>Showing {label} in the totals, chart and page list.</p>)}
    </div>
    <p className="adm-hint adm-an-anonymous-note" style={{ visibility: data.anonymous_views ? 'visible' : 'hidden' }}>{(data.anonymous_views || 0).toLocaleString()} older anonymous page views have no recorded source or visitor identity and remain Unknown. New anonymous views are checked for named crawlers and automated browsers, which appear under Bots; aggregate counts and time are saved; new visitor counts use anonymous browser tokens without names or emails. Historical anonymous views cannot be reliably reclassified. Reading time is recorded when the page is left; older views may have no saved time or hourly breakdown.</p>
  </>
}

export function Analytics() {
  const [params, setParams] = useSearchParams()
  const setPage = (key: string, n: number) => setParams(previous => { const next = new URLSearchParams(previous); next.set(key, String(n)); return next }, { replace: true, preventScrollReset: true })
  const resetPages = () => setParams(previous => { const next = new URLSearchParams(previous); next.delete('analyticsPage'); next.delete('referrerPage'); return next }, { replace: true, preventScrollReset: true })
  const [days, setDays] = useState(30)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [visitors, setVisitors] = useState<VisitorStats | null>(null)
  const [visitorLoading, setVisitorLoading] = useState(true)
  const [visitorError, setVisitorError] = useState('')
  const [createdDates, setCreatedDates] = useState<Record<string, string>>({})
  const [activity, setActivity] = useState<HubActivity[] | null>(null)
  const [activityError, setActivityError] = useState('')
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [section, setSection] = useState('')
  const [source, setSource] = useState<AnalyticsSourceFilter>(DEFAULT_ANALYTICS_SOURCE)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [statsLoading, setStatsLoading] = useState(true)
  const [activityLoading, setActivityLoading] = useState(true)
  const refreshing = statsLoading || activityLoading || visitorLoading
  useEffect(() => {
    let live = true
    Promise.resolve(supabase.from('activity_log').select('kind,slug,created_at').eq('action', 'create').order('created_at', { ascending: true }).limit(1000)).then(({ data }) => {
      if (live) setCreatedDates(analyticsCreationDates((data || []) as AnalyticsCreationRow[]))
    }).catch(() => {})
    return () => { live = false }
  }, [])
  useEffect(() => {
    let live = true
    setError('')
    setStatsLoading(true)
    // Settled views are re-checked for bots once per visit to Analytics, before the figures load.
    botSweep ||= Promise.resolve(supabase.rpc('classify_bot_views')).then(() => {}, () => {})
    botSweep.then(() => supabase.rpc('hub_traffic_stats', { _days: days, ...(source ? { _source: source } : {}) })).then(({ data, error }) => {
      if (!live) return
      if (error || !data) setError(error?.message || 'Analytics are available to Admins only.')
      else setData(data as unknown as AnalyticsData)
    }).catch(() => { if (live) setError('Unable to refresh traffic stats. Please try again.') })
      .finally(() => { if (live) setStatsLoading(false) })
    return () => { live = false }
  }, [days, source, refreshVersion])
  useEffect(() => {
    let live = true
    setActivityError('')
    setActivityLoading(true)
    Promise.resolve(supabase.rpc('hub_activity_analytics', { _days: days })).then(({ data, error }) => {
      if (!live) return
      if (error || !data) setActivityError(error?.message || 'Hub activity is available to Admins only.')
      else setActivity((data as unknown as HubActivityData).activity || [])
    }).catch(() => { if (live) setActivityError('Unable to refresh Hub activity. Please try again.') })
      .finally(() => { if (live) setActivityLoading(false) })
    return () => { live = false }
  }, [days, refreshVersion])
  useEffect(() => {
    let live = true
    setVisitorError('')
    setVisitorLoading(true)
    Promise.resolve(supabase.rpc('hub_visitor_stats', { _days: days, ...(source ? { _source: source } : {}) })).then(({ data, error }) => {
      if (!live) return
      if (error || !data) { setVisitors(null); setVisitorError('Unable to load visitor counts. Please refresh data.') }
      else setVisitors(data as unknown as VisitorStats)
    }).catch(() => { if (live) { setVisitors(null); setVisitorError('Unable to load visitor counts. Please refresh data.') } }).finally(() => { if (live) setVisitorLoading(false) })
    return () => { live = false }
  }, [days, source, refreshVersion])
  const pages = useMemo(() => sortAnalyticsPages(data?.pages || []).map((p) => {
    const known = KNOWN[p.kind]?.[p.slug]
    const key = `${p.kind}:${p.slug}`
    return { ...p, title: analyticsTitle(p.kind, p.slug, known), publishDate: analyticsPageDate(known, BUILT_IN_CREATION_DATES[key] ?? createdDates[key]), path: analyticsPath(p.kind, p.slug), sectionLabel: analyticsSectionLabel(p, KIND_LABEL[known?.type]) }
  }), [data, createdDates])
  const sections = useMemo(() => analyticsSections(data?.pages || []), [data])
  const shown = pages.filter((p) => (!section || analyticsSectionKind(p) === section) && `${p.title} ${p.path} ${p.sectionLabel}`.toLowerCase().includes(q.trim().toLowerCase()))
  const paged = analyticsPage(shown, Number(params.get('analyticsPage') || 1))
  const referrers = analyticsPage((data?.referrers || []).filter(r => analyticsSourceMatches(r.source, source)), Number(params.get('referrerPage') || 1))
  const pagination = (result: ReturnType<typeof analyticsPage>, key: string, label: string) => result.total > 0 && <nav className="adm-an-pagination" aria-label={`${label} pagination`}>
    <span>{result.start}–{result.end} of {result.total}</span>
    {result.count > 1 && <><button type="button" className="adm-pill" disabled={result.page === 1} onClick={() => setPage(key, result.page - 1)}>Previous</button><span>Page {result.page} of {result.count}</span><button type="button" className="adm-pill" disabled={result.page === result.count} onClick={() => setPage(key, result.page + 1)}>Next</button></>}
  </nav>
  const hourly = data?.days === 1
  const series = data ? analyticsChartForSection(data, section) : null
  const chartRows = hourly
    ? (series?.hourly || []).map(d => ({ key: d.hour, label: analyticsHour(d.hour), date: analyticsDate(d.hour), views: d.views }))
    : (series?.daily || []).map(d => ({ key: d.day, label: d.day, date: '', views: d.views }))
  const viewScale = analyticsViewScale(chartRows)
  const peak = viewScale[viewScale.length - 1] ?? 1
  const chartTicks = [...new Set(hourly
    ? [0, 6, 12, 18, chartRows.length - 1]
    : [0, Math.floor((chartRows.length - 1) / 2), chartRows.length - 1])].filter(i => i >= 0 && i < chartRows.length)
  const hubCatalog: HubRow[] = [
    { key: 'page:home', title: 'Hub', type: 'Hub page', url: '/' },
    ...Object.values(PR).map((interest: any) => ({ key: `problem:${interest.slug}`, title: interest.title || interest.name || interest.slug, type: 'Interest', url: `/interests/${interest.slug}` })),
    ...instagram['posts'].map((post: any) => ({ key: `instagram:${post.id}`, title: post.alt || `Post from @${instagram['account'].handle}`, type: 'Instagram post', url: post.permalink, external: true })),
    ...social.map(platform => ({ key: `social:${socialPlatformId(platform)}`, title: platform['name'], type: 'Social media platform', url: platform['url'], external: true })),
    ...faqs.map(faq => ({ key: `faq:${faq['q']}:/`, title: faq['q'], type: 'FAQ', url: '/' })),
  ]
  const sourceAttributed = source !== '' && source !== 'people'
  const hubRows = combinedHubRows(pages, activity || [], hubCatalog, sourceAttributed).filter(row => `${row.title} ${row.type} ${row.url}`.toLowerCase().includes(q.trim().toLowerCase()))
  const hubPaged = analyticsPage(hubRows, Number(params.get('analyticsPage') || 1))
  const t = data?.totals
  const stats = data && t ? analyticsTotalsForSection(data, section) : null
  const medianVisitors = section ? visitors?.section_median_daily_visitors?.[section] : visitors?.median_daily_visitors
  const medianPageViewsPerDay = data ? analyticsMedianPageViewsPerDay(data, section) : undefined
  return <section className="adm-card adm-analytics" aria-label="Traffic Stats">
    <div className="adm-card-head">
      <div className="adm-seg" role="group" aria-label="Period">{ANALYTICS_PERIODS.map(([n, l]) => <button key={n} type="button" className={days === n ? 'is-on' : ''} aria-pressed={days === n} onClick={() => { resetPages(); setDays(n) }}>{l}</button>)}</div>
      <button type="button" className="adm-pill adm-an-refresh adm-an-refresh--stats" aria-label={refreshing ? 'Refreshing…' : 'Refresh data'} disabled={refreshing} onClick={() => setRefreshVersion(version => version + 1)}><RefreshCw size={15} aria-hidden="true" /><span className="adm-an-refresh-label">{refreshing ? 'Refreshing…' : 'Refresh data'}</span></button>
    </div>
    {error && <p className="adm-err">{error}</p>}
    {visitorError && <p className="adm-err">{visitorError}</p>}
    {activityError && <p className="adm-err">{activityError}</p>}
    {!data && !error && <p className="adm-hint">Loading…</p>}
    {data && t && stats && <>
      <div className="adm-an-block">
        <h3>Traffic sources</h3>
        <p className="adm-hint adm-an-source-intro">Source of each page arrival, including navigation from another Hub or main-site page. Direct can include bookmarks, email or apps that do not share a referrer.</p>
        <div className="adm-an-sections adm-an-sources" role="group" aria-label="Traffic source">
          <button type="button" className={source === 'people' ? 'is-on' : ''} aria-pressed={source === 'people'} onClick={() => { resetPages(); setSource('people') }}><b>All (no Bots)</b><span className="adm-an-source-stat"><span className="adm-an-source-icon">{I.eyeFill}</span>{(data.sources || []).filter(s => s.source !== 'bot').reduce((n, s) => n + s.views, 0)}<span className="adm-sr-only"> views</span></span></button>
          <button type="button" className={!source ? 'is-on' : ''} aria-pressed={!source} onClick={() => { resetPages(); setSource('') }}><b>All sources</b><span className="adm-an-source-stat"><span className="adm-an-source-icon">{I.eyeFill}</span>{(data.sources || []).reduce((n, s) => n + s.views, 0)}<span className="adm-sr-only"> views</span></span></button>
          {sortAnalyticsSources(data.sources || []).map((s) => {
            const views = data.sources?.find(r => r.source === s)?.views || 0
            const total = (data.sources || []).reduce((n, r) => n + r.views, 0)
            return <button key={s} type="button" className={source === s ? 'is-on' : ''} aria-pressed={source === s} onClick={() => { resetPages(); setSource(s) }}><b>{SOURCE_LABEL[s]}</b><span className="adm-an-source-stat"><span className="adm-an-source-icon">{I.eyeFill}</span>{views}<span className="adm-sr-only"> views</span> · {total ? Math.round(views / total * 100) : 0}%</span></button>
          })}
        </div>
        <div className="adm-an-referrers-slot"><details className="adm-an-block" style={{ visibility: referrers.total ? 'visible' : 'hidden' }}><summary>Referring sites and pages</summary><ul>{referrers.items.map(r => <li key={`${r.source}:${r.referrer}`}>{r.referrer} · {SOURCE_LABEL[r.source]} · {r.views} views</li>)}</ul>{pagination(referrers, 'referrerPage', 'Referring sites')}<div className="adm-an-referrer-notes"><SourceExplanations source={source} data={data} /></div></details></div>
        <div className="adm-an-source-notes"><SourceExplanations source={source} data={data} /></div>
      </div>
      {sections.length > 0 && <div className="adm-an-block">
        <h3>By section</h3>
        <div className="adm-an-sections">
          <button type="button" className={!section ? 'is-on' : ''} aria-pressed={!section} aria-label={`All ${formatViewStatistic(t.views)} views`} onClick={() => { resetPages(); setSection('') }}><b>All</b><span className="adm-an-section-metrics"><span className="adm-an-section-metric">{I.eyeFill}{formatViewStatistic(t.views)}<span className="adm-sr-only"> views</span></span></span></button>
          {sections.map((s) => <button key={s.kind} type="button" className={section === s.kind ? 'is-on' : ''} aria-pressed={section === s.kind} aria-label={`${s.label} ${formatViewStatistic(s.views)} views, ${s.pages} ${s.pages === 1 ? 'page' : 'pages'}`} onClick={() => { resetPages(); setSection(section === s.kind ? '' : s.kind) }}>
            <b>{s.label}</b><span className="adm-an-section-metrics"><span className="adm-an-section-metric">{I.eyeFill}{formatViewStatistic(s.views)}<span className="adm-sr-only"> views</span></span><span className="adm-an-section-metric">{I.pageFill}{s.pages}<span className="adm-sr-only"> {s.pages === 1 ? 'page' : 'pages'}</span></span></span>
          </button>)}
        </div>
      </div>}
      <div className="adm-an-block">
        <h3>Stats</h3>
        <dl className="adm-an-totals">
          <div><dt title="Median visitors per day">Median visitors per day</dt><dd>{formatViewStatistic(medianVisitors == null ? undefined : Math.round(medianVisitors))}</dd></div>
          <div><dt>Visitors</dt><dd>{visitors ? (section ? visitors.sections[section] ?? 0 : visitors.visitors).toLocaleString() : '—'}</dd></div>
          <div><dt><span className="adm-an-stat-label-full">Median page views per day</span><span className="adm-an-stat-label-mobile">Median views / day</span></dt><dd>{formatViewStatistic(medianPageViewsPerDay === undefined ? undefined : Math.round(medianPageViewsPerDay))}</dd></div>
          <div><dt>Views</dt><dd>{formatViewStatistic(stats.views)}</dd></div>
          <div><dt className="adm-an-median-label">Median time on page</dt><dd>{formatTimeStatistic(stats.median_seconds ?? undefined)}</dd></div>
          <div><dt>Total time spent</dt><dd>{stats.total_seconds > 0 ? longTime(stats.total_seconds) : '—'}</dd></div>
        </dl>
        <p className="adm-hint">Median visitors is the median number of distinct browsers per day, using only days with recorded visitors. Visitors counts distinct browsers across pages in the selected period, source and section. Counting starts with new visits; older page totals cannot reveal visitors. Different browsers/devices, cleared storage or token expiry after 90 days can count separately. Browser opt-outs and saved analytics refusal are excluded.</p>
      </div>
      <div className="adm-an-block adm-an-chart-block">
        <h3>{hourly ? 'Views per hour' : 'Views per day'}</h3>
        <div className="adm-an-chart-frame" style={{ '--adm-an-scale-width': `${peak.toLocaleString().length}ch` } as CSSProperties} role="img" aria-label={hourly
          ? `Views per hour for 1 day in Pacific Time. Hour on the x axis; Views on the y axis, from 0 to ${peak}.`
          : `Views per day for the last ${data.days} days in Pacific Time. Date on the x axis; Views on the y axis, from 0 to ${peak}.`}>
          <span className="adm-an-y-label">Views</span>
          <div className="adm-an-y-scale">{[...viewScale].reverse().map(n => <span key={n}>{n.toLocaleString()}</span>)}</div>
          <div className="adm-an-chart">
            <div className="adm-an-grid" aria-hidden="true">{viewScale.map(n => <span key={n} />)}</div>
            {chartRows.map((d) => <span key={d.key} data-tip={`${[d.date, d.label].filter(Boolean).join(' · ')} · ${d.views} ${d.views === 1 ? 'view' : 'views'}`}><i style={{ height: `${(d.views / peak) * 100}%` }} /></span>)}
          </div>
          <div className="adm-an-axis">{chartTicks.map(i => <span key={i} style={{ left: `${((i + .5) / chartRows.length) * 100}%` }}>{chartRows[i]?.label}</span>)}</div>
          <span className="adm-an-x-label">{hourly ? 'Hour' : 'Date'} (Pacific Time)</span>
        </div>
      </div>
      <div className="adm-an-block adm-an-pages-block">
        <div className="adm-an-pages-head">
          <h3>{section === 'hub' ? 'Hub activity' : 'Pages'}</h3>
          {section === 'hub' && <div className="adm-an-pages-copy"><p className="adm-hint">Opens counts links activated on the Hub homepage, including articles, podcasts, Biohackers and other destinations. FAQ expansions count in both Views and Opens. Opening counts require analytics permission and exclude known bots; new homepage link counts start with this update.</p>{sourceAttributed && <p className="adm-hint">FAQ views and link opens have no traffic-source attribution.</p>}{!activity && !activityError && <p className="adm-hint">Loading activity…</p>}</div>}
          <AdminSearch value={q} onChange={value => { resetPages(); setQ(value) }} />
        </div>
        <div className="adm-an-scroll">
          <table className={`adm-an-table ${section === 'hub' ? 'adm-an-hub-table' : 'adm-an-pages-table'}`}>
            {section === 'hub' ? <>
              <thead><tr><th>Item</th><th>Type</th><th className="num">Views</th><th className="num">Opens</th><th className="num">Median time</th><th className="num">Total time</th><th className="num">Last activity</th></tr></thead>
              <tbody>{hubPaged.items.map(row => <tr key={row.key}>
                <td><a href={row.external ? row.url : hubPath(row.url)} target="_blank" rel="noreferrer">{row.title}</a>{!row.external && <small>{row.url}</small>}</td>
                <td>{row.type}</td>
                <td className="num">{formatViewStatistic(row.views)}</td>
                <td className="num">{formatViewStatistic(row.opens)}</td>
                <td className="num">{formatTimeStatistic(row.median_seconds ?? undefined)}</td>
                <td className="num">{(row.total_seconds ?? 0) > 0 ? longTime(row.total_seconds ?? 0) : '—'}</td>
                <td className="num">{row.last ? analyticsDate(row.last) : '—'}</td>
              </tr>)}</tbody>
            </> : <><thead><tr><th>Page</th><th>Section</th><th className="num">Views</th><th className="num">Median time</th><th className="num">Total time</th><th className="num">Publish date</th><th className="num">Last viewed</th></tr></thead>
            <tbody>{paged.items.map((p) => <tr key={`${p.kind}:${p.slug}`}>
              <td><a href={hubPath(p.path)} target="_blank" rel="noreferrer">{p.title}</a><small className={`adm-an-page-path${['article', 'episode'].includes(p.kind) ? ' adm-an-page-path--content' : ''}`}>{p.path}</small></td>
              <td>{p.sectionLabel}</td>
              <td className="num">{formatViewStatistic(p.views)}</td>
              <td className="num">{formatTimeStatistic(p.median_seconds ?? undefined)}</td>
              <td className="num">{p.total_seconds > 0 ? longTime(p.total_seconds) : '—'}</td>
              <td className="num">{p.publishDate ? <time dateTime={p.publishDate}>{p.publishDate}</time> : '—'}</td>
              <td className="num">{p.last_view ? analyticsDate(p.last_view) : '—'}</td>
            </tr>)}</tbody></>}
          </table>
        </div>
        {pagination(section === 'hub' ? hubPaged : paged, 'analyticsPage', section === 'hub' ? 'Hub activity' : 'Pages')}
        {!(section === 'hub' ? hubRows : shown).length && <p className="adm-hint">{pages.length ? 'No pages match.' : 'No visits recorded in this period yet.'}</p>}
      </div>
    </>}
  </section>
}
