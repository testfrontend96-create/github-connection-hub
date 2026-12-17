// Visitor statistics for Admins: the latest saved copy of the figures Lovable records
// for the published site. Rows in site_stats are readable by team admins only.
import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { formatDuration, formatDay, type StatsData } from './statsFormat'

type Row = { captured_at: string; range_start: string; range_end: string; data: StatsData }

const n = (v: number) => v.toLocaleString('en-US')

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <section className="adm-stat-list">
      <h3>{title}</h3>
      {rows.length ? (
        <ul>
          {rows.map(([label, value]) => (
            <li key={label}>
              <span className="adm-stat-bar" style={{ width: `${(value / max) * 100}%` }} />
              <span className="adm-stat-label" title={label}>{label}</span>
              <b>{n(value)}</b>
            </li>
          ))}
        </ul>
      ) : <p className="adm-hint">Nothing recorded.</p>}
    </section>
  )
}

export function Stats() {
  const [row, setRow] = useState<Row | null | undefined>(undefined)
  const [err, setErr] = useState('')
  const [metric, setMetric] = useState<1 | 2>(1)
  useEffect(() => {
    supabase.from('site_stats').select('captured_at,range_start,range_end,data').order('captured_at', { ascending: false }).limit(1)
      .then(({ data, error }) => {
        if (error) { setErr(error.message); setRow(null); return }
        setRow(((data || [])[0] as unknown as Row) || null)
      })
  }, [])

  if (row === undefined) return <div className="adm-card"><p className="adm-hint">Loading statistics…</p></div>
  if (!row) return <div className="adm-card"><div className="adm-card-head"><div><h2>Statistics</h2><p>{err ? `Statistics could not be loaded: ${err}` : 'No statistics have been saved yet.'}</p></div></div></div>

  const d = row.data
  const t = d.totals
  const days = d.days || []
  const max = Math.max(1, ...days.map((x) => x[metric]))
  const cards: [string, string][] = [
    ['Visits', n(t.visits)],
    ['Page views', n(t.pageviews)],
    ['Pages per visit', t.pagesPerVisit.toFixed(2)],
    ['Average visit', formatDuration(t.visitSeconds)],
    ['Bounce rate', `${Math.round(t.bounceRate)}%`],
  ]
  return (
    <div className="adm-card adm-stats">
      <div className="adm-card-head">
        <div>
          <h2>Statistics</h2>
          <p>Visits to the published site, {formatDay(row.range_start)} – {formatDay(row.range_end, true)}. Saved copy from {formatDay(row.captured_at.slice(0, 10), true)}; it does not update by itself.</p>
        </div>
      </div>
      <div className="adm-stat-cards">
        {cards.map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}
      </div>
      <section className="adm-stat-chart">
        <div className="adm-stat-chart-head">
          <h3>Per day</h3>
          <div className="adm-seg" role="group" aria-label="Chart figure">
            <button type="button" className={metric === 1 ? 'is-on' : ''} aria-pressed={metric === 1} onClick={() => setMetric(1)}>Visits</button>
            <button type="button" className={metric === 2 ? 'is-on' : ''} aria-pressed={metric === 2} onClick={() => setMetric(2)}>Page views</button>
          </div>
        </div>
        <ol className="adm-stat-days" aria-label={metric === 1 ? 'Visits per day' : 'Page views per day'}>
          {days.map((x) => (
            <li key={x[0]} data-tip={`${formatDay(x[0])}: ${n(x[metric])}`} aria-label={`${formatDay(x[0])}: ${n(x[metric])}`}>
              <span style={{ height: `${(x[metric] / max) * 100}%` }} />
            </li>
          ))}
        </ol>
        <div className="adm-stat-axis"><span>{days[0] ? formatDay(days[0][0]) : ''}</span><span>{days.length ? formatDay(days[days.length - 1][0]) : ''}</span></div>
      </section>
      <div className="adm-stat-grid">
        <Bars title="Most visited pages" rows={d.pages || []} />
        <Bars title="Where visits came from" rows={d.sources || []} />
        <Bars title="Countries" rows={d.countries || []} />
        <Bars title="Devices" rows={d.devices || []} />
      </div>
      <p className="adm-hint">Each visit is counted on its own, so one person returning counts again. “Direct” means no referring site was recorded.</p>
    </div>
  )
}
