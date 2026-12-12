import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { HubSectionNav, PageHead } from '../components/chrome'
import { EpisodeCard } from '../components/ui'
import { Button, SearchField } from '../components/controls'
import { episodes, T } from '../lib/data'
import { filterEpisodes } from '../lib/browsing'
import podLogo from '../assets/biohack-your-world-logo-white.svg.asset.json'
import { Img } from '../components/Img'

export default function Podcast() {
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  useEffect(() => { const v = params.get('q'); if (v !== null) setQuery(v) }, [params])
  const [topic, setTopic] = useState(() => { const t = params.get('topic'); return t && T[t] ? t : 'all' })
  const topicList = useMemo(() => [...new Set(episodes.flatMap(p => p.topics || []))].filter(s => T[s]) as string[], [])
  const hits = filterEpisodes(episodes, query, topic)
  return (
    <>
      <PageHead compact accent="#5757D7" title="Podcast"
        lede="Conversations with researchers, physicians and practitioners on the science of biohacking.">
        <span className="pod-logo"><Img src={podLogo.url} alt="Biohack Your World podcast" /></span>
        <HubSectionNav activeHref="/podcast" />
      </PageHead>
      <section className="section blog-listing podcast-listing"><div className="wrap">
        <div className="content-filter-bar">
          <div className="podcast-search-row">
            <SearchField label="Search podcast episodes" placeholder="Search episodes or guests…" value={query} onChange={setQuery} />
            <p className="content-result-count" aria-live="polite">{hits.length} {hits.length === 1 ? 'episode' : 'episodes'}</p>
          </div>
          <div className="chip-row" aria-label="Episode topics">
            <Button className={`chip${topic === 'all' ? ' is-active' : ''}`} aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>All topics</Button>
            {topicList.map(s => <Button key={s} className={`chip${topic === s ? ' is-active' : ''}`} aria-pressed={topic === s} onClick={() => setTopic(s)}>{T[s].name}</Button>)}
          </div>
        </div>
        <div className="grid g3">
          {hits.map((p, index) => <EpisodeCard key={p.slug} slug={p.slug} priority={index < 6} directory />)}
        </div>
        {hits.length === 0 && <div className="content-empty"><p>No episodes match your search and topic.</p><Button className="chip" onClick={() => { setQuery(''); setTopic('all') }}>Clear filters</Button></div>}
      </div></section>
    </>
  )
}
