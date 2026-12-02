import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { HubSectionNav, PageHead } from '../components/chrome'
import { ArticleCard, AuthorHover } from '../components/ui'
import { articles, T, clip, pretty } from '../lib/data'
import { Button, SearchField } from '../components/controls'
import { articleTopic, BLOG_INITIAL_ARTICLE_COUNT, filterArticles } from '../lib/browsing'
import { Img } from '../components/Img'

export default function Blog() {
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  useEffect(() => { const q = params.get('q'); if (q !== null) setQuery(q) }, [params])
  const topicParam = params.get('topic')
  const topicChip = topicParam && T[topicParam] ? topicParam : null
  const [category, setCategory] = useState(topicChip ? `topic:${topicChip}` : 'all')
  const sorted = useMemo(() => [...articles].sort((a, b) => (a.date < b.date ? 1 : -1)), [])
  const categories = useMemo(() => [...new Set(articles.flatMap(a => a.categories || []))].filter(value => value !== 'Blog').sort() as string[], [])
  const hits = (category.startsWith('topic:') ? filterArticles(sorted, query, 'all').filter(a => (a.topics || []).includes(category.slice(6))) : filterArticles(sorted, query, category)).filter(a => !query.trim() || a.title.toLowerCase().includes(query.trim().toLowerCase()))
  const [shown, setShown] = useState(BLOG_INITIAL_ARTICLE_COUNT)
  useEffect(() => setShown(BLOG_INITIAL_ARTICLE_COUNT), [query, category])
  const [lead, ...rest] = hits.slice(0, shown)
  return (
    <>
      <PageHead compact title="Blog" lede="Biohacking insights: the source to unleash your potential.">
        <HubSectionNav activeHref="/blog" />
      </PageHead>
      <section className="section blog-listing"><div className="wrap">
        <div className="content-filter-bar">
          <div className="blog-search-row">
            <SearchField label="Search blog articles" placeholder="Search articles…" value={query} onChange={setQuery} />
            <p className="content-result-count" aria-live="polite">{hits.length} {hits.length === 1 ? 'article' : 'articles'}</p>
          </div>
          <div className="chip-row" aria-label="Article categories">
            <Button className={`chip${category === 'all' ? ' is-active' : ''}`} aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All categories</Button>
            {topicChip && <Button className={`chip${category === `topic:${topicChip}` ? ' is-active' : ''}`} aria-pressed={category === `topic:${topicChip}`} onClick={() => setCategory(`topic:${topicChip}`)}>{T[topicChip].name}</Button>}
            {categories.map(value => <Button key={value} className={`chip${category === value ? ' is-active' : ''}`} aria-pressed={category === value} onClick={() => setCategory(value)}>{value}</Button>)}
          </div>
        </div>
        <div className="grid g3">
          {lead && <Link className="card card--lead card--author" to={`/articles/${lead.slug}`}>
            {lead.image && <span className="card-thumb" data-k="article"><Img src={lead.image} alt="" loading="lazy" /><AuthorHover slug={lead.slug} /></span>}
            <span className="tag tag--article">{articleTopic(lead, T)}</span>
            <h3>{lead.title}</h3><p>{clip(lead.excerpt, 150)}</p>
            <div className="card-meta"><span>{pretty(lead.date)}</span><span>{lead.readTime} min read</span></div>
          </Link>}
          {rest.map((a) => <ArticleCard key={a.slug} slug={a.slug} author />)}
        </div>
        {hits.length > shown && <div className="blog-more"><Button className="btn-dark" onClick={() => setShown(n => n + 6)}>Load more</Button></div>}
        {hits.length === 0 && <div className="content-empty"><p>No articles match your search and category.</p><Button className="chip" onClick={() => { setQuery(''); setCategory('all') }}>Clear filters</Button></div>}
      </div></section>
    </>
  )
}
