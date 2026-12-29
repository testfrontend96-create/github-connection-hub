import { PageHead } from '../components/chrome'
import { Mention } from '../components/ui'
import { reports } from '../lib/data'

export default function Simple() {
  return (
    <>
      <PageHead crumbs={[['Hub', '/'], ['Reports', null]]} title="Reports" lede="Industry statistics, original surveys and conference reports." />
      <section className="section"><div className="wrap">
        {!reports.length && <p>No reports are publicly available yet.</p>}
        {reports.map((r) => (
          <article key={r['slug']} id={r['slug']} className="story--row" style={{ padding: '28px 0', borderTop: '1px solid var(--line)' }}>
            <span className="kick" data-k="report">{r['kind']}</span>
            <h2 style={{ fontSize: '1.5rem', letterSpacing: '-.03em', margin: '8px 0 10px', color: 'var(--ink)' }}>{r['title']}</h2>
            <p style={{ color: '#3A3A42', maxWidth: '70ch' }}>{r['excerpt']}</p>
            <div className="stats stats--3" style={{ margin: '18px 0', maxWidth: 640 }}>
              {(r['stats'] || []).map((s: any, i: number) => <div key={i} className="stat"><b>{s.v}</b><span>{s.l}</span></div>)}
            </div>
            <div className="mentions">{r['entities'].map((s: string) => <Mention key={s} slug={s} />)}</div>
          </article>
        ))}
      </div></section>
    </>
  )
}
