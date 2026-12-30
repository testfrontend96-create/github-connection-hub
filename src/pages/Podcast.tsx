import { useEffect, useLayoutEffect, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from '@/lib/hubRouter'
import { HubSectionNav, PageHead } from '../components/chrome'
import { EpisodeCard } from '../components/ui'
import { Button, MobileSearchButton, SearchField } from '../components/controls'
import { episodes, PILLARS, T } from '../lib/data'
import { filterEpisodes } from '../lib/browsing'
import { readPodcastVisit, savePodcastVisit } from '../lib/podcastVisit'
import { useHydrated } from '../lib/hydration'
import podLogo from '../assets/biohack-your-world-logo-white.svg.asset.json'
import { Img } from '../components/Img'

export default function Podcast() {
  const [params] = useSearchParams()
  const { key } = useLocation()
  const navigationType = useNavigationType()
  // A full page load starts from the server copy; its saved visit is applied right after.
  const hydrated = useHydrated()
  const [saved, setSaved] = useState(() => hydrated && navigationType === 'POP' ? readPodcastVisit(sessionStorage, key) : undefined)
  const [query, setQuery] = useState(saved?.query ?? params.get('q') ?? '')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const topicParam = params.get('topic')
  const validTopic = (value?: string | null) => value && T[value] ? value : 'all'
  const [topic, setTopic] = useState(validTopic(saved?.topic ?? topicParam))
  const hits = filterEpisodes(episodes, query, topic)
  useEffect(() => {
    if (saved || navigationType !== 'POP') return
    const visit = readPodcastVisit(sessionStorage, key)
    if (!visit) return
    setSaved(visit)
    setQuery(visit.query)
    setTopic(validTopic(visit.topic))
    // Only on arrival: later filter changes belong to the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useLayoutEffect(() => {
    if (!saved) return
    window.scrollTo({ top: saved.scrollY, behavior: 'instant' })
    const frame = requestAnimationFrame(() => window.scrollTo({ top: saved.scrollY, behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [saved])
  useEffect(() => {
    const remember = () => savePodcastVisit(sessionStorage, key, { query, topic, scrollY: window.scrollY })
    remember()
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', remember)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', remember)
    }
  }, [key, query, topic])
  return (
    <>
      <PageHead compact accent="#5757D7" title="Podcast"
        lede="Conversations with researchers, physicians and practitioners on the science of biohacking."
        searchAction={<MobileSearchButton open={mobileSearchOpen} onToggle={() => setMobileSearchOpen(!mobileSearchOpen)} controls="podcast-mobile-search" />}>
        <span className="pod-logo"><Img src={podLogo.url} alt="Biohack Your World podcast" /></span>
        <HubSectionNav activeHref="/podcast" />
      </PageHead>
      <section className="section blog-listing podcast-listing"><div className="wrap">
        <div className="content-filter-bar">
          <div id="podcast-mobile-search" className={`podcast-search-row mobile-search-panel${mobileSearchOpen ? ' is-open' : ''}`}>
            <SearchField key={String(mobileSearchOpen)} autoFocus={mobileSearchOpen} label="Search" placeholder="Search" value={query} onChange={setQuery} />
            <p className="content-result-count" aria-live="polite">{hits.length} {hits.length === 1 ? 'episode' : 'episodes'}</p>
          </div>
          <div className="chip-row" aria-label="Episode topics">
            <Button className={`chip${topic === 'all' ? ' is-active' : ''}`} aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>All topics</Button>
            {PILLARS.map(([s, name]) => <Button key={s} className={`chip${topic === s ? ' is-active' : ''}`} aria-pressed={topic === s} onClick={() => setTopic(s)}>{name}</Button>)}
          </div>
        </div>
        <div className="grid g3">
          {hits.map((p, index) => <EpisodeCard key={p['slug']} slug={p['slug']} priority={index < 6} directory />)}
        </div>
        {hits.length === 0 && <div className="content-empty"><p>No episodes match your search and topic.</p><Button className="chip" onClick={() => { setQuery(''); setTopic('all') }}>Clear filters</Button></div>}
      </div></section>
    </>
  )
}
