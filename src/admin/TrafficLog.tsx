// Admin-only, temporary per-view log: switched on for a set number of hours, then inspected here.
import { canChangeTracking } from './role'
import { Fragment, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { supabase } from '../integrations/supabase/client'
import type { Tables } from '../integrations/supabase/types'
import { SOURCE_LABEL, type TrafficSource } from '../lib/trafficSource'
import { formatDuration } from '../lib/activeTime'
import { countryForTimezone } from '../lib/timezoneCountry'
import { AdminSearch } from './AdminSearch'
import { askDelete } from './Confirm'

type Row = Tables<'traffic_detail_log'>
export const LOG_PAGE_SIZE = 100
const HOURS = [2, 6, 12, 24] as const
const pacific = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' })
const when = (iso: string) => pacific.format(new Date(iso))

/** A short browser and device name; the full agent stays in the row's details. */
export function agentLabel(agent: string | null): string {
  if (!agent) return 'No browser name'
  const named = agent.match(/[a-z0-9._-]*(?:bot|crawler|spider)[a-z0-9._-]*|headlesschrome|python-requests|curl|playwright|puppeteer/i)?.[0]
  const browser = named || (agent.match(/(Edg|OPR|Firefox|CriOS|FxiOS|Chrome|Version)\/(\d+)/) || []).slice(1, 3).join(' ')
    .replace('Edg', 'Edge').replace('OPR', 'Opera').replace('CriOS', 'Chrome').replace('FxiOS', 'Firefox').replace('Version', 'Safari')
  const device = /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) ? 'iPad' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Mac OS X/.test(agent) ? 'Mac' : /Linux|X11/.test(agent) ? 'Linux' : ''
  return [browser || 'Other', device].filter(Boolean).join(' · ')
}
const countryNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
/** The country's full name; the hosting reports only a two-letter code. */
export function countryName(code: string | null): string {
  const key = (code || '').trim().toUpperCase()
  if (!key) return ''
  if (key === 'XX') return 'Unknown country'
  if (key === 'T1') return 'Tor network'
  if (!/^[A-Z]{2}$/.test(key)) return code || ''
  try { return countryNames?.of(key) || key } catch { return key }
}
/** Two-letter codes of the countries whose full name contains the typed text, so a search by name finds them. */
export function countryCodesFor(term: string): string[] {
  const wanted = term.trim().toLowerCase()
  if (wanted.length < 3) return []
  const found: string[] = []
  for (let a = 65; a <= 90; a += 1) for (let b = 65; b <= 90; b += 1) {
    const code = String.fromCharCode(a, b)
    const name = countryName(code)
    if (name !== code && name.toLowerCase().includes(wanted)) found.push(code)
  }
  return found.slice(0, 20)
}
/** Keeps a typed search from breaking the filter it is placed into. */
export const logSearchTerm = (q: string) => q.replace(/[,()%*\\"]/g, ' ').trim().slice(0, 100)

/** The full country name indicated by the visitor's browser time zone. */
export function timezoneLocation(timezone: string | null): string {
  return countryName(countryForTimezone(timezone))
}

const sourceLabel = (row: Row) => row.source === 'bot' ? `Bots${row.bot_reason === 'known_bot' ? ' · named crawler' : row.bot_reason === 'automation' ? ' · automated browser' : row.bot_reason === 'legacy_link' ? ' · old filter link' : ''}` : SOURCE_LABEL[row.source as TrafficSource] || row.source || '—'

export function TrafficLog() {
  const [until, setUntil] = useState<string | null>(null)
  const [startedBy, setStartedBy] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [hours, setHours] = useState<number>(6)
  const [open, setOpen] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const term = logSearchTerm(q)
  useEffect(() => {
    let live = true
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const settings = await supabase.from('traffic_detail_settings').select('active_until, started_by').maybeSingle()
        let query = supabase.from('traffic_detail_log').select('*', { count: 'exact' }).order('id', { ascending: false }).range((page - 1) * LOG_PAGE_SIZE, page * LOG_PAGE_SIZE - 1)
        if (term) query = query.or([...['ip', 'path', 'user_agent', 'network', 'country', 'region', 'city', 'source', 'referrer', 'timezone'].map(column => `${column}.ilike.%${term}%`), ...countryCodesFor(term).map(code => `country.eq.${code}`)].join(','))
        const log = await query
        if (!live) return
        if (settings.error || log.error) setError(settings.error?.message || log.error?.message || 'Unable to load the traffic log.')
        else {
          setError('')
          setUntil(settings.data?.active_until ?? null)
          setStartedBy(settings.data?.started_by ?? '')
          setRows(log.data)
          setTotal(log.count ?? log.data.length)
        }
      } catch { if (live) setError('Unable to load the traffic log. Please try again.') }
      finally { if (live) setLoading(false) }
    }, term ? 300 : 0)
    return () => { live = false; window.clearTimeout(timer) }
  }, [page, term, version])
  const active = until !== null && new Date(until).getTime() > Date.now()
  const change = async (work: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true)
    try {
      const { error } = await work()
      if (error) setError(error.message)
      else { setPage(1); setVersion(v => v + 1) }
    } catch { setError('That did not go through. Please try again.') }
    finally { setBusy(false) }
  }
  const canControl = canChangeTracking()
  const pages = Math.max(1, Math.ceil(total / LOG_PAGE_SIZE))
  const facts = (row: Row): [string, string | number | null][] => [
    ['Full address', [row.host, row.path].filter(Boolean).join('')], ['Came from', row.referrer], ['Source the browser reported', row.claimed_source],
    ['Arrival', row.navigation], ['Browser', row.user_agent], ['Languages (request)', row.accept_language], ['Languages (browser)', row.languages],
    ['Time zone', row.timezone], ['Screen', row.screen], ['Window', row.viewport], ['Pixel ratio', row.dpr], ['Touch points', row.touch],
    ['Processor cores', row.cores], ['Memory (GB)', row.memory], ['Platform', row.platform], ['Automation flag', row.webdriver ? 'Yes' : 'No'],
    ['Network number', row.asn], ['Page load id', row.tab_id], ['View id', row.view_id],
  ]
  return <section className="adm-card adm-analytics adm-log" aria-label="Traffic Log">
    <div className="adm-card-head">
      <div className="adm-log-switch">
        <p role="status"><b>{active ? 'Detailed logging is on' : 'Detailed logging is off'}</b>{active && until ? ` until ${when(until)} Pacific Time${startedBy ? `, started by ${startedBy}` : ''}.` : '.'}</p>
        {!canControl ? null : active
          ? <button type="button" className="adm-pill" disabled={busy} onClick={() => change(() => supabase.rpc('set_traffic_detail', { _hours: 0 }))}>Stop logging</button>
          : <>
            <div className="adm-seg" role="group" aria-label="Log for">{HOURS.map(n => <button key={n} type="button" className={hours === n ? 'is-on' : ''} aria-pressed={hours === n} onClick={() => setHours(n)}>{n} hours</button>)}</div>
            <button type="button" className="adm-btn" disabled={busy} onClick={() => change(() => supabase.rpc('set_traffic_detail', { _hours: hours }))}>Start logging</button>
          </>}
      </div>
      <button type="button" className="adm-pill adm-an-refresh adm-an-refresh--stats" aria-label={loading ? 'Refreshing…' : 'Refresh data'} disabled={loading} onClick={() => setVersion(v => v + 1)}><RefreshCw size={15} aria-hidden="true" /><span className="adm-an-refresh-label">{loading ? 'Refreshing…' : 'Refresh data'}</span></button>
    </div>
    <p className="adm-hint">While logging is on, every page view on the live site is saved here with its address, location, network and browser details. It stops by itself when the time runs out, and Traffic Stats keeps counting as usual. Entries stay until {canControl ? 'you delete them' : 'an Admin deletes them'}.{canControl ? '' : ' Only an Admin can start, stop or delete the log.'}</p>
    {error && <p className="adm-err" role="alert">{error}</p>}
    <div className="adm-an-block">
      <div className="adm-log-bar">
        <h3>{total.toLocaleString()} {total === 1 ? 'entry' : 'entries'}</h3>
        {canControl && <button type="button" className="adm-pill" disabled={busy || !rows?.length} onClick={async () => {
          if (await askDelete('the traffic log', 'Every saved entry is removed for good. Traffic Stats is not affected.')) await change(() => supabase.rpc('clear_traffic_detail'))
        }}>Delete log</button>}
      </div>
      <AdminSearch value={q} onChange={value => { setPage(1); setQ(value) }} />
      <div className="adm-an-scroll">
        <table className="adm-an-table adm-log-table">
          <thead><tr><th>Time (Pacific)</th><th>Page</th><th>Source</th><th className="num">Time on page</th><th>IP address</th><th>IP Location</th><th>Time Zone</th><th>Network</th><th>Browser</th><th><span className="adm-sr">Details</span></th></tr></thead>
          <tbody>{(rows || []).map(row => {
            return <Fragment key={row.id}>
            <tr>
              <td className="adm-log-nowrap">{when(row.created_at)}</td>
              <td><b>{row.path || `${row.kind}:${row.slug}`}</b>{row.referrer && <small>from {row.referrer}</small>}</td>
              <td>{sourceLabel(row)}</td>
              <td className="num">{row.seconds ? formatDuration(row.seconds) : '—'}</td>
              <td>{row.ip ? <button type="button" className="adm-log-link" title="Show only this address" onClick={() => { setPage(1); setQ(row.ip || '') }}>{row.ip}</button> : '—'}</td>
              <td>{[row.city, row.region, countryName(row.country)].filter(Boolean).join(', ') || '—'}</td>
              <td title={row.timezone || ''}>{timezoneLocation(row.timezone) || '—'}</td>
              <td>{row.network || '—'}</td>
              <td title={row.user_agent || ''}>{agentLabel(row.user_agent)}</td>
              <td><button type="button" className="adm-pill" aria-expanded={open === row.id} onClick={() => setOpen(open === row.id ? null : row.id)}>{open === row.id ? 'Hide' : 'Details'}</button></td>
            </tr>
            {open === row.id && <tr className="adm-log-more"><td colSpan={10}>
              <dl>{facts(row).filter(([, value]) => value !== null && value !== '').map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
              <h4>Everything the request carried</h4>
              <pre>{JSON.stringify({ connection: row.cf, headers: row.headers }, null, 2)}</pre>
            </td></tr>}
          </Fragment>
          })}</tbody>
        </table>
      </div>
      {total > 0 && <nav className="adm-an-pagination" aria-label="Traffic log pagination">
        <span>{(page - 1) * LOG_PAGE_SIZE + 1}–{Math.min(page * LOG_PAGE_SIZE, total)} of {total}</span>
        {pages > 1 && <><button type="button" className="adm-pill" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button type="button" className="adm-pill" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></>}
      </nav>}
      {rows && !rows.length && <p className="adm-hint">{term ? 'No entries match.' : active ? 'No views logged yet. New visits to the live site appear here after Refresh data.' : canControl ? 'Nothing logged yet. Choose how long to log and press Start logging.' : 'Nothing logged yet.'}</p>}
      {!rows && !error && <p className="adm-hint">Loading…</p>}
    </div>
  </section>
}
