import articlePlaceholder from '../assets/placeholder-article.webp'
import episodePlaceholder from '../assets/placeholder-episode.webp'
import { Img } from './Img'
import { knowledgePicture } from './KnowledgePicture'
// Shared presentational primitives, ported from build.py render helpers so the
// existing hub.css classes style them unchanged.
import { useState } from 'react'
import { Link, useLocation } from '@/lib/hubRouter'
import { useHydrated } from '../lib/hydration'
import { Any, E, T, A, EP, KIND_LABEL, clip, pretty } from '../lib/data'
import { IconArrow } from './icons'
import AUTHORS from '../data/article-authors.json'

const AU: Record<string, { name?: string; image?: string | null; role?: string }> = AUTHORS
export const AuthorHover = ({ slug }: { slug: string }) => {
  const au = A[slug]?.['detail']?.author?.name ? A[slug]['detail'].author : AU[slug]
  if (!au?.name) return null
  return <span className="card-author"><span className="card-author-who">{au.image && <Img src={au.image} alt="" loading="lazy" />}<span><small>Written by</small><b>{au.name}</b></span></span><span className="pcard-cta">View full article<IconArrow /></span></span>
}
import { PlayButton } from './Player'
import { articleTopic } from '../lib/browsing'

export const initials = (name: string) =>
  name.replace(/,/g, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('')

export const Tag = ({ kind }: { kind: string }) => (
  <span className={`tag tag--${kind}`}>{KIND_LABEL[kind] || kind[0]?.toUpperCase() + kind.slice(1)}</span>
)

export const EvMeter = ({ level }: { level: string }) => (
  <span className="ev" data-lvl={level} title={`${level} evidence`}><i /><i /><i /></span>
)

export const Mention = ({ slug }: { slug: string }) => {
  const e = E[slug]
  if (!e) return null
  return <Link className="mention" data-t={e['type']} to={`/knowledge/${slug}`}><i />{e['name']}</Link>
}

export const CardThumb = ({ img, k = 'entity', track, children, priority = false }: { img?: string; k?: string; track?: any; children?: any; priority?: boolean }) =>
  img ? (
    <span className="card-thumb" data-k={k}>
      <Img src={img} maxW={800} sizes="(max-width: 640px) 92vw, 40vw" alt="" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" onError={e => { const el = e.currentTarget; const fb = k === 'episode' ? episodePlaceholder : articlePlaceholder; if (!el.src.endsWith(fb)) el.src = fb }} />
      {children}
      {track && <PlayButton track={track} />}
    </span>
  ) : null

const MOTIF: Record<string, number[]> = {
  report: [30, 45, 40, 62, 58, 80, 74, 100],
  wave: [40, 70, 30, 85, 55, 95, 45, 60, 80, 35, 70, 50, 90, 40, 65, 75, 30, 88, 52, 68, 44, 92],
  steps: [14, 28, 42, 56, 70, 84, 98],
}
export const Motif = ({ kind }: { kind: string }) => {
  if (kind === 'episode') return <div className="motif wave">{MOTIF['wave']?.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
  if (kind === 'report') return <div className="motif bars">{MOTIF['report']?.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
  if (kind === 'howto') return <div className="motif steps">{MOTIF['steps']?.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
  return <div className="motif dots">{Array.from({ length: 32 }).map((_, i) => <i key={i} />)}</div>
}

export const Art = ({ item, extra = '', duration, children }: { item: Any; extra?: string; duration?: string; children?: any }) => {
  const tc = item['topics']?.[0] && T[item['topics'][0]] ? T[item['topics'][0]]?.['color'] : '#21C781'
  const image = item['img'] || (item['k'] === 'entity' || item['k'] === 'howto' ? knowledgePicture({ ...item, slug: item['slug'] || item['u']?.split('/').pop() }) : undefined)
  return (
    <div className={`art ${extra}${image ? ' art--photo' : ''}`} data-k={item['k']} data-mark={item['mark']} style={{ ['--art-a' as any]: tc }}>
      {image && <Img src={image} maxW={1000} sizes="(max-width: 640px) 92vw, 50vw" alt="" loading="lazy" decoding="async" />}
      {item['audio'] && <PlayButton track={{ src: item['audio'], title: item['t'], img: item['img'], url: item['listen'] }} />}
      {duration && <span className="story-episode-duration">{duration}</span>}
      {children}
    </div>
  )
}

export function Story({ item, size = 'sm', withArt = true, dek = true, showDates = true, showReadTime = true }: { item: Any; size?: string; withArt?: boolean; dek?: boolean; showDates?: boolean; showReadTime?: boolean }) {
  const H = size === 'lead' ? 'h2' : 'h3'
  const isEpisode = item['k'] === 'episode'
  const art = withArt ? <Art item={item} extra={size === 'lead' ? 'art--wide' : ''} duration={isEpisode ? item['duration'] : undefined}>
    {!isEpisode && item['kick'] && <span className="kick story-tag--overlay" data-k={item['k']}>{item['kick']}</span>}
  </Art> : null
  const body = (
    <>
      {isEpisode ? <div className="story-episode-heading"><span className="kick" data-k="episode">Podcast</span>{showDates && <span className="story-episode-date">{pretty(item['date'])}</span>}</div> : item['kick'] && <span className="kick story-tag--inline" data-k={item['k']}>{item['kick']}</span>}
      <H>{item['t']}</H>
      {dek && <p className={item['k'] === 'article' ? 'line-clamp-2' : isEpisode ? 'episode-preview' : undefined}>{clip(item['d'], size === 'lead' ? 200 : 110)}</p>}
      {isEpisode ? <div className="meta story-episode-meta"><b>{item['guest']}</b>{!withArt && <span>{item['duration']}</span>}</div> : (showReadTime || item['k'] !== 'article' || showDates) && <div className="meta">{(showReadTime || item['k'] !== 'article') && <b>{item['meta']}</b>}{showDates && <span>{pretty(item['date'])}</span>}</div>}
    </>
  )
  if (size === 'sm' && withArt)
    return <Link className="story story--sm" to={item['u']}><div className="story-copy">{body}</div>{art}</Link>
  return <Link className={`story story--${size}`} to={item['u']}>{art}{body}</Link>
}

export function ArticleCard({ slug, dark = false, author = false, showDates = true, showReadTime = true }: { slug: string; dark?: boolean; author?: boolean; showDates?: boolean; showReadTime?: boolean }) {
  const a = A[slug]
  if (!a) return null
  const topic = articleTopic(a, T)
  return (
    <Link className={`${dark ? 'card card--dark' : 'card'}${author ? ' card--author' : ''}`} to={`/articles/${slug}`}>
      <CardThumb img={a['image']} k="article">
        {author && <AuthorHover slug={slug} />}
        <span className="tag tag--article card-tag--overlay">{topic}</span>
      </CardThumb>
      <span className="tag tag--article card-tag--inline">{topic}</span>
      <h3>{a['title']}</h3><p className="line-clamp-2">{clip(a['excerpt'], 118)}</p>
      {(showDates || showReadTime) && <div className="card-meta">{showDates && <span>{pretty(a['date'])}</span>}{showReadTime && <span>{a['readTime']} min read</span>}</div>}
    </Link>
  )
}

export function EpisodeCard({ slug, dark = false, priority = false, directory = false }: { slug: string; dark?: boolean; priority?: boolean; directory?: boolean }) {
  const p = EP[slug]
  if (!p) return null
  const track = p['audio'] ? { src: p['audio'], title: p['title'], img: p['image'], url: p['listenUrl'] } : undefined
  return (
    <div className="card-wrap">
      <Link className={dark ? 'card card--dark' : 'card'} to={`/podcast/${slug}`}>
        <CardThumb img={p['image']} k="episode" track={track} priority={priority}>
          <span className={`story-episode-duration${directory ? '' : ' episode-card-mobile-detail'}`}>{p['duration']}</span>
        </CardThumb>
        {!directory && <div className="episode-card-heading">
          <span className="tag tag--episode">{p['number'] ? (p['season'] ? `Season ${Number(p['season'])} • Episode ${Number(p['number'])}` : `Episode ${Number(p['number'])}`) : 'Podcast'}</span>
          <span className="episode-card-date">{pretty(p['date'])}</span>
        </div>}
        <h3>{p['title']}</h3><p className="episode-preview">{clip(p['description'], 110)}</p>
        <div className="card-meta"><span className="font-bold">{p['guest']}</span>{!directory && <span className="episode-card-duration">{p['duration']}</span>}<span className={`episode-card-date${directory ? '' : ' episode-card-mobile-detail'}`}>{pretty(p['date'])}</span></div>
      </Link>
    </div>
  )
}

export function EntityCard({ slug, dark = false }: { slug: string; dark?: boolean }) {
  const e = E[slug]
  if (!e) return null
  return (
    <Link className={dark ? 'card card--dark' : 'card'} to={`/knowledge/${slug}`}>
      <Tag kind={e['type']} /><h3>{e['name']}</h3><p>{clip(e['summary'], 120)}</p>
    </Link>
  )
}

export function PersonPhoto({ b, cls, eager = false }: { b: Any; cls: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false)
  if (b['image'] && !broken) return <span className={cls}><Img src={b['image']} alt="" {...(eager ? {} : { loading: 'lazy' as const })} decoding="async" onError={() => setBroken(true)} /></span>
  return <span className={`${cls} ${cls}--none`} aria-hidden="true"><b>{initials(b['name'])}</b></span>
}

export function OpenBiohackerCard({ onSubmitProfile }: { onSubmitProfile?: () => void }) {
  return <article className="pcard pcard--open"><div className="pcard-open">
    <span className="pcard-media" aria-hidden="true" />
    <span className="pcard-body"><h3 className="pcard-name">Open</h3>
      {onSubmitProfile && <button type="button" className="ul-open pcard-submit" onClick={onSubmitProfile}>Submit profile</button>}
    </span>
  </div></article>
}

// Breadcrumbs follow the visitor's actual path through the Hub (session trail),
// falling back to the page's own hierarchy when it was opened directly.
const TRAIL_KEY = 'hub:trail'
const LABEL_KEY = 'hub:crumb-labels'
const DIR_LABELS: Record<string, string> = { '/blog': 'Blog', '/podcast': 'Podcast', '/knowledge-base': 'Insights', '/biohackers': 'Top Biohackers', '/faq': 'FAQ' }
const readJSON = <T,>(k: string, d: T): T => { try { return JSON.parse(sessionStorage.getItem(k) || '') as T } catch { return d } }
export function recordTrail(path: string) {
  if (typeof sessionStorage === 'undefined') return
  if (path === '/') { sessionStorage.setItem(TRAIL_KEY, '[]'); return }
  // Opening a section from the navigation starts a fresh trail, so an older
  // article never lingers behind a podcast episode.
  if (DIR_LABELS[path] || /^\/(topics|interests)$/.test(path)) { sessionStorage.setItem(TRAIL_KEY, JSON.stringify([path])); return }
  let trail = readJSON<string[]>(TRAIL_KEY, [])
  const i = trail.indexOf(path)
  trail = i >= 0 ? trail.slice(0, i + 1) : [...trail, path].slice(-6)
  sessionStorage.setItem(TRAIL_KEY, JSON.stringify(trail))
}

export function Crumbs({ items }: { items: [string, string | null][] }) {
  const { pathname } = useLocation()
  // The server draws the page's own hierarchy; the visitor's trail replaces it once the browser has taken over.
  const hydrated = useHydrated()
  const current = items[items.length - 1]
  const labels = hydrated ? readJSON<Record<string, string>>(LABEL_KEY, {}) : {}
  if (hydrated && current && labels[pathname] !== current[0]) {
    labels[pathname] = current[0]; sessionStorage.setItem(LABEL_KEY, JSON.stringify(labels))
  }
  const trail = hydrated ? readJSON<string[]>(TRAIL_KEY, []) : []
  const idx = trail.indexOf(pathname)
  const prior = (idx >= 0 ? trail.slice(0, idx) : trail).filter(p => p !== '/' && (labels[p] || DIR_LABELS[p]))
  const full: [string, string | null][] = prior.length
    ? [['Hub', '/'], ...prior.map(p => [labels[p] || DIR_LABELS[p], p] as [string, string]), [current?.[0] ?? '', null]]
    : items
  // Hub always shows, plus at most the last three steps (current page included).
  const list = (full.length > 4 ? [full[0], ...full.slice(-3)] : full).filter((x): x is [string, string | null] => !!x)
  const back = list[list.length - 2]
  return (<>
    {back?.[1] && <nav className="crumbs crumbs--back" aria-label="Back"><Link to={back[1]}>‹ {back[0]}</Link></nav>}
    <nav className="crumbs crumbs--full" aria-label="Breadcrumb">
      {list.map(([label, href], i) => (
        <span key={i}>
          {href ? <Link to={href}>{label}</Link> : <span className="crumb-current" aria-current="page">{label}</span>}
          {i < list.length - 1 && <span>/</span>}
        </span>
      ))}
    </nav>
  </>)
}
