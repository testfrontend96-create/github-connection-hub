import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from '@/lib/hubRouter'
import { HubSectionNav, PageHead } from '../components/chrome'
import { ArticleCard, AuthorHover } from '../components/ui'
import { articles, PILLARS, T, clip, pretty } from '../lib/data'
import { Button, MobileSearchButton, SearchField } from '../components/controls'
import { articleTopic, BLOG_INITIAL_ARTICLE_COUNT, filterArticles, moreBlogArticles } from '../lib/browsing'
import { readBlogVisit, saveBlogVisit } from '../lib/blogVisit'
import { changeBlogQuery, changeBlogTopic } from '../lib/blogFilters'
import { Img } from '../components/Img'
import { useTopicRankingVersion } from '../lib/topicRanking'
import { useHydrated } from '../lib/hydration'

export default function Blog() {
  useTopicRankingVersion()
  const [params] = useSearchParams()
  const { key } = useLocation()
  const navigationType = useNavigationType()
  // A full page load starts from the server copy; its saved visit is applied right after (see the effect below).
  const hydrated = useHydrated()
  const [saved, setSaved] = useState(() => hydrated && navigationType === 'POP' ? readBlogVisit(sessionStorage, key) : undefined)
  const [query, setQuery] = useState(saved?.query ?? params.get('q') ?? '')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const topicParam = params.get('topic')
  const validTopic = (value?: string | null) => value && T[value] ? value : 'all'
  const [topic, setTopic] = useState(validTopic(saved?.topic ?? topicParam))
  const sorted = useMemo(() => [...articles].sort((a, b) => (a['date'] < b['date'] ? 1 : -1)), [])
  // Show every Hub topic, including new topics awaiting their first article.
  const topicChips = PILLARS
  const searching = !!query.trim()
  const hits = filterArticles(sorted, query, searching ? 'all' : topic).filter(a => !query.trim() || a['title'].toLowerCase().includes(query.trim().toLowerCase()))
  const [shown, setShown] = useState(saved?.shown ?? BLOG_INITIAL_ARTICLE_COUNT)
  const applyFilters = (next: { query: string; topic: string }) => { setQuery(next.query); setTopic(next.topic); setShown(BLOG_INITIAL_ARTICLE_COUNT) }
  const changeQuery = (value: string) => applyFilters(changeBlogQuery({ query, topic }, value))
  const changeTopic = (value: string) => applyFilters(changeBlogTopic(value))
  useEffect(() => {
    if (saved || navigationType !== 'POP') return
    const visit = readBlogVisit(sessionStorage, key)
    if (!visit) return
    setSaved(visit)
    setQuery(visit.query)
    setTopic(validTopic(visit.topic))
    setShown(visit.shown)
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
    const remember = () => saveBlogVisit(sessionStorage, key, { query, topic, shown, scrollY: window.scrollY })
    remember()
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', remember)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', remember)
    }
  }, [key, query, topic, shown])
  const [lead, ...rest] = hits.slice(0, shown)
  return (
    <>
      <PageHead compact title="Blog" lede="Insights: the source to unleash your potential"
        searchAction={<MobileSearchButton open={mobileSearchOpen} onToggle={() => setMobileSearchOpen(!mobileSearchOpen)} controls="blog-mobile-search" />}>
        <HubSectionNav activeHref="/blog" />
      </PageHead>
      <section className="section blog-listing"><div className="wrap">
        <div className="content-filter-bar">
          <div id="blog-mobile-search" className={`blog-search-row mobile-search-panel${mobileSearchOpen ? ' is-open' : ''}`}>
            <SearchField key={String(mobileSearchOpen)} autoFocus={mobileSearchOpen} label="Search" placeholder="Search" value={query} onChange={changeQuery} />
            <p className="content-result-count" aria-live="polite">{hits.length} {hits.length === 1 ? 'article' : 'articles'}</p>
          </div>
          <div className="chip-row" aria-label="Article topics">
            {searching && <Button className="chip is-active" aria-pressed={true}>Search</Button>}
            <Button className={`chip${!searching && topic === 'all' ? ' is-active' : ''}`} aria-pressed={!searching && topic === 'all'} onClick={() => changeTopic('all')}>All topics</Button>
            {topicChips.map(([slug, name]) => <Button key={slug} className={`chip${!searching && topic === slug ? ' is-active' : ''}`} aria-pressed={!searching && topic === slug} onClick={() => changeTopic(slug)}>{name}</Button>)}
          </div>
        </div>
        <div className="grid g3">
          {lead && <Link className="card card--lead card--author" to={`/articles/${lead['slug']}`}>
            {lead['image'] && <span className="card-thumb" data-k="article"><Img src={lead['image']} alt="" loading="lazy" /><AuthorHover slug={lead['slug']} /><span className="tag tag--article card-tag--overlay">{articleTopic(lead, T)}</span></span>}
            <span className="tag tag--article card-tag--inline">{articleTopic(lead, T)}</span>
            <h3>{lead['title']}</h3><p>{clip(lead['excerpt'], 150)}</p>
            <div className="card-meta"><span>{pretty(lead['date'])}</span><span>{lead['readTime']} min read</span></div>
          </Link>}
          {rest.map((a) => <ArticleCard key={a['slug']} slug={a['slug']} author />)}
        </div>
        {hits.length > shown && <div className="blog-more"><Button className="btn-dark" onClick={() => setShown(moreBlogArticles)}>Load more</Button></div>}
        {hits.length === 0 && <div className="content-empty"><p>No articles match your search and topic.</p><Button className="chip" onClick={() => { changeQuery(''); changeTopic('all') }}>Clear filters</Button></div>}
      </div></section>
    </>
  )
}
