import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useNavigate } from '@/lib/hubRouter'
import { MobileSearchButton, MoreLink, SearchField } from '../components/controls'
import { HubSearch } from '../components/HubSearch'
import { HubSectionNav, useHueTracking } from '../components/chrome'
import { guideUrl } from '../lib/browsing'
import { Story, Motif, ArticleCard, Tag, PersonPhoto, OpenBiohackerCard } from '../components/ui'
import { isOpenBiohacker } from '../lib/biohackerEntry'
import { SocLogo } from '../components/social'
import { FaqList } from '../components/FaqList'
import { BalancedStoryGrid } from '../components/BalancedStoryGrid'
import { IconArrow } from '../components/icons'
import { homeFeature, popular, siteSetting } from '../lib/remote'
import { resolveHero, resolveSocialHero, startHereValue, heroLayoutValue } from '../lib/homeSelection'
import { selectHomePeople } from '../lib/homePeople'
import { getRouteApi } from '@tanstack/react-router'
import { seededRandom, useHydrated } from '../lib/hydration'
import { HOME_TOPIC_SECTIONS, selectTopicStories } from '../lib/homeTopicStories'
import blogTilePhoto from '../assets/home/blog-tile.png.asset.json'
import podcastTilePhoto from '../assets/home/podcast-tile.png.asset.json'
import blogTileMobile from '../assets/home/blog-tile-mobile.png.asset.json'
import podcastTileMobile from '../assets/home/podcast-tile-mobile.png.asset.json'
import { Img } from '../components/Img'
import { KnowledgePicture } from '../components/KnowledgePicture'
import { useTopicRankingVersion } from '../lib/topicRanking'
import { trackInstagramOpen } from '../lib/instagramTracking'
import { socialPlatformId, trackSocialOpen } from '../lib/socialTracking'
import {
  feed, problems, PILLARS, T, E, articles, howtos, faqs, social,
  hackers, instagram, instagramTop, clip,
} from '../lib/data'
import type { Any } from '../lib/data'




const HOME_TOPIC_QUESTIONS: Record<string, string> = {
  peptides: 'What should I know about peptides?',
  longevity: 'What slows biological aging?',
  sleep: 'How can I improve my sleep?',
  cognition: 'What improves focus and clarity?',
  supplements: 'Which supplements are worth taking?',
}

function Tile({ item, cls }: { item: any; cls: string }) {
  const photo = !!item.img
  return (
    <Link className={`tile ${cls}${photo ? ' tile--photo' : ''}`} data-k={item.k} to={item.u}>
      {/* phone screens carry their own artwork (item.imgMobile): both tiles then
          run image-over-copy, so the wide art is shown whole across the top */}
      {photo && (
        <span className="tile-photo">
          <Img className="tile-photo-desk" src={item.img} maxW={1200} sizes="(max-width: 640px) 128px, (max-width: 1199px) 48vw, 32vw" alt="" loading="lazy" decoding="async" />
          {item.imgMobile && <Img className="tile-photo-mob" src={item.imgMobile} maxW={1000} sizes="(max-width: 640px) 128px, (max-width: 1199px) 48vw, 32vw" alt="" loading="lazy" decoding="async" />}
        </span>
      )}
      {/* Podcast titles use the full row; other formats retain their label. */}
      {item.k === 'episode'
        ? <div className="tile-head tile-head--episode"><h3>{item.t}</h3></div>
        : item.kick
        ? <div className="tile-head"><h3>{item.t}</h3><span className="kick" data-k={item.k}>{item.kick}</span></div>
        : <h3>{item.t}</h3>}
      <p>{clip(item.d, 400)}</p>
      {item.k !== 'article' && <div className="meta">{item.k === 'episode' && <span className="podcast-label podcast-label--mobile">Podcast</span>}<b>{item.guest || item.meta}</b><span className="episode-duration">{item.duration || ''}</span></div>}
      <Motif kind={item.k} />
    </Link>
  )
}

const rootRoute = getRouteApi('__root__')

export default function Home() {
  useTopicRankingVersion()
  const heroRef = useHueTracking()
  const { headingOnly } = heroLayoutValue(siteSetting('hero_layout'))
  useLayoutEffect(() => {
    const board = heroRef.current
    const nav = board?.querySelector('.hub-section-nav')
    if (!board || !(nav instanceof HTMLElement) || !headingOnly) return
    const measure = () => {
      // Match the directory band's bottom padding, compensating for its
      // visual navigation offset on desktop and phones.
      const inset = window.innerWidth > 900 ? 12.625 : window.innerWidth > 600 ? 17 : 11.3125
      board.style.setProperty('--hub-heading-height', `${nav.getBoundingClientRect().bottom - board.getBoundingClientRect().top + inset}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    observer.observe(nav)
    measure()
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [headingOnly, heroRef])
  const [query, setQuery] = useState('')
  const [hubOpen, setHubOpen] = useState(false)
  const navigate = useNavigate()
  const items = feed()
  const used = new Set<string>()
  const take = (pred: (i: any) => boolean, n: number) => {
    const out: any[] = []
    for (const it of items) {
      if (used.has(it['u']) || !pred(it)) continue
      out.push(it); used.add(it['u'])
      if (out.length === n) break
    }
    return out
  }
  const hero = resolveHero(['lead', 'blog', 'podcast'].map(homeFeature).filter(Boolean), {
    article: items.filter(i => i['k'] === 'article').map(i => ({ ...i, slug: i['u'].split('/').pop() })),
    episode: items.filter(i => i['k'] === 'episode').map(i => ({ ...i, slug: i['u'].split('/').pop() })),
  }, { article: popular('article'), episode: popular('episode') })
  const lead = hero['lead'], tileA = hero['blog'], tileB = hero['podcast']
  for (const item of [lead, tileA, tileB]) if (item) used.add(item.u)
  const startHere = startHereValue(siteSetting('start_here'), problems.map(p => p['slug']))
  const brief = take((i) => i.k !== 'entity', 5)
  const latest = [...articles].sort((a, b) => (a['date'] < b['date'] ? 1 : -1)).filter((a) => !used.has(`/articles/${a['slug']}`)).slice(0, 2)
  const instagramPost = resolveSocialHero(instagram['posts'], siteSetting('social_hero'), popular('social'))

  // explainers: Term of the month (peptides) + three
  const feat = E['peptides']
  const moreTerms = ['fasting-insulin', 'autophagy', 'vo2-max'].map((s) => E[s]).filter((e): e is Any => !!e)

  // pillar sections
  const pillarUsed = new Set<string>()
  const pillarSections = HOME_TOPIC_SECTIONS.map(([slug, label], n) => {
    const t = T[slug]
    if (!t) return null
    const pool = items.filter((i) => (i['topics'] || []).includes(slug))
    if (pool.length < 2) return null
    pool.sort((a, b) => (a['k'] === 'entity' ? 1 : 0) - (b['k'] === 'entity' ? 1 : 0))
    const fresh = selectTopicStories(pool.filter((i) => !pillarUsed.has(i['u'])).length ? pool.filter((i) => !pillarUsed.has(i['u'])) : pool, slug)
    const leadI = fresh[0], rest = fresh.slice(1, 4)
    if (!leadI) return null;
    [leadI, ...rest].forEach((i) => pillarUsed.add(i['u']))
    return (
      <section key={slug} className={'pillar' + (n % 2 ? ' pillar--flip' : '')} style={{ ['--sc' as any]: t['color'] }}>
        <div className="sec-head"><h3>{HOME_TOPIC_QUESTIONS[slug] || t['question']}</h3><Link className="topic-cta" to={`/topics/${slug}`}>{label}<IconArrow /></Link></div>
        <div className="spine"><span>{label}</span></div>
        <BalancedStoryGrid><Story item={leadI} size="md" showDates={false} showReadTime={false} />{rest.map((i) => <Story key={i['u']} item={i} size="sm" showDates={false} showReadTime={false} />)}</BalancedStoryGrid>
      </section>
    )
  })

  const hydrated = useHydrated()
  const { seed } = rootRoute.useLoaderData()
  const [frontPeople] = useState(() => {
    // A full page load: the picks come from the request's seed so the server copy and the browser agree.
    if (!hydrated) return selectHomePeople(hackers, seededRandom(seed), [])
    let previous: string[] = []
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('hub:home-people') || '[]')
      if (Array.isArray(saved)) previous = saved.filter((value): value is string => typeof value === 'string')
    } catch { /* Selection still works when browser storage is unavailable. */ }
    const selected = selectHomePeople(hackers, Math.random, previous)
    try { sessionStorage.setItem('hub:home-people', JSON.stringify(selected.map(person => person['slug']))) } catch { /* Storage is optional. */ }
    return selected
  })

  // Remembered so the next visit to the homepage in this tab shows other people.
  useEffect(() => {
    try { sessionStorage.setItem('hub:home-people', JSON.stringify(frontPeople.map(person => person['slug']))) } catch { /* Storage is optional. */ }
  }, [frontPeople])

  return (
    <div className="home">
      <section className={`board on-dark hub-hue${headingOnly ? ' board--heading-only' : ''}`} ref={heroRef}>
        <div className="wrap">
        <div className="hub-masthead">
          <div className="page-head-title"><h1>Biohacking Hub</h1><MobileSearchButton open={hubOpen} onToggle={() => setHubOpen(!hubOpen)} controls="hub-search-dialog" /></div>
          <HubSectionNav activeHref="/" />
          <form role="search" onSubmit={event => { event.preventDefault(); setHubOpen(true) }}
            onFocusCapture={event => { if ((event.target as HTMLElement).tagName === 'INPUT') { (event.target as HTMLElement).blur(); setHubOpen(true) } }}>
            <SearchField label="Search" placeholder="Search" value={query} onChange={v => { setQuery(v); setHubOpen(true) }} />
          </form>
          {hubOpen && <HubSearch initial={query} onClose={() => { setHubOpen(false); setQuery('') }} />}
        </div>
        <div className="bento bento--social">
          <Link className={'tile tile--lead' + (lead.img ? ' tile--photo' : '')} data-k={lead.k} to={lead.u}>
            {lead.img && <span className="tile-photo"><Img src={lead.img} maxW={1600} sizes="(max-width: 900px) 92vw, 60vw" alt="" width={1600} height={900} loading="eager" fetchPriority="high" decoding="async" /></span>}
            <span className="kick" data-k={lead.k}>{lead.kick}</span>
            {/* no read time here: the headline gets the tile's full width */}
            <div className="lead-head"><h2>{lead.t}</h2></div>
            <p>{clip(lead.d, 180)}</p>
          </Link>
          <div className="tile tile--problems" id="interests">
            <h3 style={{ fontSize: '1.1rem' }}>{startHere.title}</h3>
            {startHere.body?.trim() && <p>{startHere.body}</p>}
            <div className="prob-chips">{startHere.chips.map(slug => problems.find(p => p['slug'] === slug)).filter((p): p is Any => !!p).map((p) => <Link key={p['slug']} to={`/interests/${p['slug']}`}>{p['name']}</Link>)}</div>
          </div>
          <div className="tile tile--brief">
            <h3 style={{ fontSize: '1.1rem' }}>Five things to know</h3>
            <ol className="brief">{brief.map((i) => <li key={i.u}><Link to={i.u}>{i.t}</Link><small>{i.kick}</small></li>)}</ol>
          </div>
          <Tile item={{ ...tileA, img: blogTilePhoto.url, imgMobile: tileA.img || blogTileMobile.url }} cls="tile--a" />
          <Tile item={{ ...tileB, img: podcastTilePhoto.url, imgMobile: tileB.img || podcastTileMobile.url }} cls="tile--b" />
          {instagramPost && (
            <a className="tile tile--instagram" href={instagramPost.permalink} onClick={() => trackInstagramOpen(instagramPost.id)} target="_blank" rel="noopener noreferrer" aria-label="View this post on Instagram">
              <span className="instagram-photo">
                <Img src={instagramPost.image} alt={instagramPost.alt || `Post from @${instagram['account'].handle}`} decoding="async" width={1638} height={2047} />
                <span className="instagram-name" aria-hidden="true"><SocLogo name="Instagram" /></span>
              </span>
              <div className="instagram-copy">
                <h3>{instagramPost.alt || `Post from @${instagram['account'].handle}`}</h3>
              </div>
            </a>
          )}
        </div>
      </div></section>

      <div className="wrap">
        <div className="rail-head" style={{ marginTop: 44 }}>Latest articles <MoreLink to="/blog">All articles</MoreLink></div>
        <div className="grid g2" style={{ marginTop: 4 }}>{latest.map((a) => <ArticleCard key={a['slug']} slug={a['slug']} showDates={false} showReadTime={false} />)}</div>
      </div>

      <div className="wrap">
        <div className="rail-head rail-head--terms" style={{ marginTop: 30 }}>Top terms <MoreLink to="/knowledge-base">Insights</MoreLink></div>
        <div className="explainers">
          {feat && (
            <Link className="explainer explainer--feature" to={`/knowledge/${feat['slug']}`}>
              <KnowledgePicture entry={feat} className="home-entry-picture"><span className="home-entry-tag--overlay"><Tag kind={feat['type']} /></span></KnowledgePicture>
              <div className="home-entry-copy">
              <span className="kick" data-k="entity">Term of the month</span>
              <span className="term"><span className="term-name">{feat['name']}</span><span className="home-entry-tag--inline"><Tag kind={feat['type']} /></span></span><p>{feat['summary']}</p>
              </div>
            </Link>
          )}
          {moreTerms.map((e) => (
            <Link key={e['slug']} className="explainer" to={`/knowledge/${e['slug']}`}>
              <KnowledgePicture entry={e} className="home-entry-picture"><span className="home-entry-tag--overlay"><Tag kind={e['type']} /></span></KnowledgePicture>
              <div className="home-entry-copy">
              <span className="term"><span className="term-name">{e['name']}</span><span className="home-entry-tag--inline"><Tag kind={e['type']} /></span></span><p>{clip(e['summary'], 105)}</p>
              </div>
            </Link>
          ))}
        </div>
        <div id="topics">
          <div className="pillar-cats pillar-cats--global">
            <div className="rail-head">Topics</div>
            <div className="chip-row">{PILLARS.map(([slug, label]) => <Link key={slug} className="chip cat-chip topic-chip" to={`/topics/${slug}`}>{label}</Link>)}</div>
          </div>
          {pillarSections}
        </div>
      </div>

      <section className="igband on-dark"><div className="wrap">
        <div className="sec-head" style={{ marginBottom: 24 }}>
          <h2 style={{ color: '#fff' }}>From Instagram</h2>
          <p className="q" style={{ color: 'rgba(255,255,255,.5)' }}>Posts from @{instagram['account'].handle}{instagram['account'].followers ? ` · ${instagram['account'].followers} followers` : ''}</p>
          <MoreLink href={instagram['account'].url}>Follow on Instagram</MoreLink>
        </div>
        <div className="igrid">
          {instagramTop(4).map((p, i) => (
            <a key={i} className="ig" href={p.permalink} onClick={() => trackInstagramOpen(p.id)} target="_blank" rel="noopener noreferrer" aria-label={`View on Instagram: ${p.alt || p.id}`}>
              <span className="ig-media">
                <Img src={p.image} alt={p.alt || ''} loading="lazy" decoding="async" />
                <span className="ig-kind">{p.media_type === 'REELS' ? 'Reel' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carousel' : 'Post'}</span>
              </span>
            </a>
          ))}
        </div>
      </div></section>

      <div className="wrap">
        <section className="sec" style={{ ['--sc' as any]: 'var(--indigo)' }}>
          <div className="sec-head"><h2>Top biohackers</h2><p className="q">The people shaping the field</p><MoreLink to="/biohackers">All profiles</MoreLink></div>
          <div className="pgrid" style={{ paddingBottom: 30 }}>
            {frontPeople.map((b) => {
              if (isOpenBiohacker(b)) return <OpenBiohackerCard key={b['slug']} />
              const focus = (b['focus'] || []).filter((x: string) => x in E)
              return (
                <article key={b['slug']} className="pcard">
                  <Link className="pcard-link" to={`/biohackers/${b['slug']}`}>
                    <span className="pcard-media">
                      <PersonPhoto b={b} cls="pcard-photo" />
                      <span className="pcard-more">
                        <span className="pcard-summary">{clip(b['known'] || b['summary'], 190)}</span>
                        {focus.length > 0 && <span className="pcard-focus">{focus.map((x: string) => <span key={x}>{E[x]?.['name']}</span>)}</span>}
                        <span className="pcard-cta">View full profile<IconArrow /></span>
                      </span>
                    </span>
                    <span className="pcard-body"><h3 className="pcard-name">{b['name']}</h3><span className="pcard-title">{b['title']}</span></span>
                  </Link>
                </article>
              )
            })}
          </div>
        </section>

        <section className="sec" style={{ ['--sc' as any]: 'var(--teal)' }}>
          <div className="sec-head"><h2>How-to</h2><p className="q">Step-by-step guides you can run this week</p><MoreLink to="/knowledge-base?type=howto">All guides</MoreLink></div>
          <div className="howtos" style={{ paddingBottom: 30 }}>
            {howtos.slice(0, 4).map((h) => (
              <Link key={h['slug']} className="howto" to={guideUrl(h['slug'])}>
                <KnowledgePicture entry={h} className="home-entry-picture" />
                <div className="home-entry-copy">
                <span className="n">{h['steps']}<small>{h['steps'] === 1 ? 'step' : 'steps'}</small></span><h3>{h['title']}</h3><p>{clip(h['excerpt'], 90)}</p><div className="meta">{h['time']}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head"><h2>Common questions</h2><p className="q">Straight answers to what people ask most</p><MoreLink to="/faq">All FAQ</MoreLink></div>
          <div className="faqs" style={{ paddingBottom: 30 }}>
            <FaqList items={faqs.slice(0, 6).map(f => ({ q: f['q'], a: f['a'], topic: 'Getting started', entities: f['entities'] || [] }))} />
          </div>
        </section>

        <section className="sec" style={{ ['--sc' as any]: 'var(--ink)' }}>
          <div className="sec-head"><h2>Social</h2><p className="q">Connect with the community wherever you already are</p><MoreLink to="/social">All platforms</MoreLink></div>
          <div className="social" style={{ paddingBottom: 30 }}>
            {social.map((s) => (
              <a key={s['name']} className="soc" href={s['url']} onClick={() => trackSocialOpen(socialPlatformId(s))}><span className="soc-head"><SocLogo name={s['name']} /><b>{s['name']}</b></span><i>{s['handle']}</i><span>{s['blurb']}</span></a>
            ))}
          </div>
        </section>
      </div>

    </div>
  )
}
