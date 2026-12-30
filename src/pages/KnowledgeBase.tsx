import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from '@/lib/hubRouter'
import { HubSectionNav, PageHead } from '../components/chrome'
import { Tag, Mention } from '../components/ui'
import { MobileSearchButton, SearchField } from '../components/controls'
import { KnowledgePicture as EntryPicture } from '../components/KnowledgePicture'
import { entities, howtos, faqs, topics, E, T, KIND_LABEL, pretty } from '../lib/data'
import { filterKnowledge, knowledgeEntryKey } from '../lib/browsing'
import { useTopicRankingVersion } from '../lib/topicRanking'
import { trackFaqOpen } from '../lib/faqTracking'
import { readPageScroll } from '../lib/pageScroll'

const KINDS = ['topic', 'molecule', 'compound', 'biomarker', 'protocol', 'concept', 'device', 'diagnostic', 'environmental', 'howto', 'faq']
const STAT_ORDER = ['topic', 'biomarker', 'protocol', 'molecule', 'compound', 'device', 'diagnostic', 'environmental', 'concept', 'howto', 'faq']
// The filter buttons name each group in the plural; entry tags keep the singular KIND_LABEL.
const FILTER_LABEL: Record<string, string> = {
  topic: 'Topics', biomarker: 'Biomarkers', protocol: 'Protocols', molecule: 'Supplements', compound: 'Compounds',
  device: 'Devices', diagnostic: 'Diagnostics', environmental: 'Environmental', concept: 'Concepts', howto: 'How-Tos', faq: 'FAQs',
}
function faqEntries(): any[] {
  const out: any[] = faqs.map((f: any, i: number) => ({ slug: `faq-${i + 1}`, name: f.q, summary: f.a, type: 'faq', topics: f.topics || [], entities: f.entities || [] }))
  for (const e of entities) (e['faq'] || []).forEach((f: any, i: number) =>
    out.push({ slug: `faq-${e['slug']}-${i + 1}`, name: f.q, summary: f.a, type: 'faq', topics: e['topics'] || [], entities: [e['slug']] }))
  return out
}


export default function KnowledgeBase() {
  const rankingVersion = useTopicRankingVersion()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  useEffect(() => { const v = params.get('q'); if (v !== null) setQ(v) }, [params])
  const { hash, key } = useLocation()
  const navigationType = useNavigationType()
  const kind = KINDS.includes(params.get('type') || '') ? params.get('type') || 'all' : 'all'
  const setKind = (value: string) => { const next = new URLSearchParams(params); if (value === 'all') next.delete('type'); else next.set('type', value); setParams(next, { replace: true, preventScrollReset: true }) }
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const statsLayout = 'rail'

  const sorted = useMemo(() => [...entities, ...howtos.map(h => ({ ...h, name: h['title'], summary: h['excerpt'], type: 'howto' })), ...faqEntries(), ...topics.map(t => ({ ...t, summary: t['summary'] || t['tagline'] || '', type: 'topic', topics: [t['slug']], entities: [] }))].sort((a, b) => a.name.localeCompare(b.name)), [])
  // On "All", items stack by type in the same order the count list on the right shows them.
  const ordered = useMemo(() => STAT_ORDER.flatMap((k) => k === 'topic'
    ? topics.map(t => sorted.find(e => e.type === 'topic' && e.slug === t['slug'])).filter(Boolean)
    : sorted.filter((e) => e.type === k)), [sorted, rankingVersion])
  const counts = Object.fromEntries(KINDS.map(k => [k, sorted.filter(e => e.type === k).length]))
  const hits = filterKnowledge(ordered, q, kind, 'all')
  useEffect(() => {
    if (!hash) return
    const slug = decodeURIComponent(hash.slice(1))
    setOpenSlug(slug)
    // A history return already has its exact position; a direct anchor link still scrolls to its entry.
    if (navigationType === 'POP' && readPageScroll(sessionStorage, key) !== undefined) return
    const frame = requestAnimationFrame(() => document.getElementById(slug)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [hash, kind, key, navigationType])

  const statList = <div className={'kb-counts kb-counts--' + statsLayout} role="group" aria-label="Entries by type">
    <button type="button" data-kind="all" className={'kb-count' + (kind === 'all' ? ' is-active' : '')} aria-pressed={kind === 'all'} onClick={() => setKind('all')}>
      <span>All</span><b>{sorted.length}</b>
    </button>
    {STAT_ORDER.map((k) => <button key={k} type="button" data-kind={k} className={'kb-count' + (kind === k ? ' is-active' : '')} aria-pressed={kind === k}
      onClick={() => setKind(kind === k ? 'all' : k)}>
      <span>{FILTER_LABEL[k] || KIND_LABEL[k]}</span><b>{counts[k]}</b>
    </button>)}
  </div>

  return (    <>
      <PageHead compact accent="#4243B0" title="Insights"
        lede="Decode the science of your potential"
        searchAction={<MobileSearchButton open={mobileSearchOpen} onToggle={() => setMobileSearchOpen(!mobileSearchOpen)} controls="insights-mobile-search" />}>
        <svg className="kb-head-icon" viewBox="0 0 824 824" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M370.8 710.357C359.127 699.828 352.146 686.667 349.857 670.873H474.143C471.855 686.667 464.873 699.828 453.2 710.357C441.527 720.885 427.793 726.15 412 726.15C396.207 726.15 382.473 720.885 370.8 710.357ZM311.833 640.103V605.77H512.167V640.103H311.833Z" />
          <path fill="currentColor" d="M216.987 433.973C235.756 466.704 269.391 493.713 301.893 515H530.107V480.667H311.85C285.986 462.127 258.072 439.467 244.11 412.687C230.148 385.907 223.167 357.067 223.167 326.167C223.167 273.522 241.478 228.889 278.1 192.267C314.722 155.644 359.356 137 412 137L420 103C343.5 103 296.983 124.63 253.723 167.89C210.463 211.15 188.833 263.909 188.833 326.167C188.833 365.307 198.218 401.242 216.987 433.973Z" />
          <path d="M412 483.5V111" stroke="currentColor" strokeWidth="34" strokeLinejoin="round" />
          <path d="M529 497.8C561.5 497.8 623 497.8 584 423.962C654 423.962 648 350.962 605 324.962C661 299.5 644 230.462 584 230.462C616.5 180.5 567 137 518 156C518 87 430 79.5 397.5 127" stroke="currentColor" strokeWidth="34.3" strokeLinejoin="round" />
          <path d="M459.949 192C488.949 180 520.949 205 520.949 233" stroke="currentColor" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M514.449 385C530.449 388.5 565.3 388.3 548.5 345.5M468 374.5C457 411.5 444 448.5 514.449 439.5M464 267C514.449 260.5 482.5 299 503 310C523.5 321 541.449 274.5 574 292" stroke="currentColor" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
          <path fill="currentColor" d="M311.833 547V581.333H512.167V547H311.833Z" />
        </svg>
        <HubSectionNav activeHref="/knowledge-base" />
      </PageHead>

      <section className="section--tight"><div className="wrap">
        <div className={'kb-shell kb-shell--' + statsLayout}><div className="kb-shell-main">
        <div className="content-filter-bar">
          <div id="insights-mobile-search" className={`kb-search-row mobile-search-panel${mobileSearchOpen ? ' is-open' : ''}`}>
            <SearchField key={String(mobileSearchOpen)} autoFocus={mobileSearchOpen} label="Search" placeholder="Search" value={q} onChange={setQ} />
            <p className="content-result-count" aria-live="polite"><span className="kb-count-desktop">Showing {hits.length} of {sorted.length} entries</span><span className="kb-count-mobile">{hits.length} of {sorted.length}</span></p>
          </div>
        </div>
        <div className="kb-results">
          {hits.map((e) => e['type'] === 'howto' || e['type'] === 'faq' ? (
            <article key={knowledgeEntryKey(e)} id={e['slug']} className={'erow erow--expand' + (openSlug === e['slug'] ? ' is-open' : '')}>
              <button type="button" className="erow-toggle" aria-expanded={openSlug === e['slug']} aria-controls={`${e['slug']}-more`}
                onClick={() => { if (e['type'] === 'faq' && openSlug !== e['slug']) trackFaqOpen(e['name']); setOpenSlug(openSlug === e['slug'] ? null : e['slug']) }}>
                {e['type'] !== 'faq' && <EntryPicture entry={e} />}
                <div className="erow-main"><div className="erow-title-row"><div className="erow-name">{e['name']}</div><div className="erow-side">
                  <Tag kind={e['type']} />
                  <svg className="erow-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </div></div>{e['type'] !== 'faq' && <div className="erow-sum">{e['summary']}</div>}</div>
              </button>
              {openSlug === e['slug'] && <div className="erow-more" id={`${e['slug']}-more`}>
                {e['type'] === 'faq' ? <p className="erow-answer">{e['summary']}</p> : <div className="knowledge-guide-meta"><span>{e['steps']} steps · {e['time']}</span><span>{pretty(e['date'])}</span></div>}
                {e['type'] === 'howto' && e['instructions']?.length > 0 && <ol className="knowledge-guide-steps">{e['instructions'].map((step: string, i: number) => <li key={i}>{step}</li>)}</ol>}
                {e['type'] === 'howto' && e['caution'] && <p className="knowledge-guide-caution"><strong>Safety note: </strong>{e['caution']}</p>}
                {e['type'] === 'howto' && e['sources']?.length > 0 && <><p className="erow-more-label">Sources</p><ul className="knowledge-guide-sources">{e['sources'].map((source: { label: string; url: string }, i: number) => <li key={i}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a></li>)}</ul></>}
                {e['entities'].length > 0 && <p className="erow-more-label">Related entries</p>}
                {e['entities'].length > 0 && <div className="mentions">{e['entities'].map((slug: string) => <Mention key={slug} slug={slug} />)}</div>}
              </div>}
            </article>
          ) : (
            <Link key={knowledgeEntryKey(e)} className="erow" to={e['type'] === 'topic' ? `/topics/${e['slug']}` : `/knowledge/${e['slug']}`}>
              <EntryPicture entry={e} />
              <div className="erow-main"><div className="erow-title-row"><div className="erow-name">{e['name']}</div><Tag kind={e['type']} /></div><div className="erow-sum">{e['summary']}</div></div>
            </Link>
          ))}
        </div>
        {hits.length === 0 && <p className="lede">No entries match those filters yet. Try a broader combination.</p>}
        </div>{statsLayout === 'rail' && <aside className="kb-shell-side">{statList}</aside>}</div>
      </div></section>
    </>
  )
}
