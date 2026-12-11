import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MoreLink, SearchField } from '../components/controls'
import { HubSearch } from '../components/HubSearch'
import { HubSectionNav, useHueTracking } from '../components/chrome'
import { guideUrl } from '../lib/browsing'
import { Story, Motif, ArticleCard, Tag, PersonPhoto } from '../components/ui'
import { SocLogo } from '../components/social'
import { FaqList } from '../components/FaqList'
import { BalancedStoryGrid } from '../components/BalancedStoryGrid'
import { IconArrow } from '../components/icons'
import { homeFeature, popular, siteSetting } from '../lib/remote'
import { resolveHero, startHereValue } from '../lib/homeSelection'
import { selectHomePeople } from '../lib/homePeople'
import blogTilePhoto from '../assets/home/blog-tile.png.asset.json'
import podcastTilePhoto from '../assets/home/podcast-tile.png.asset.json'
import blogTileMobile from '../assets/home/blog-tile-mobile.png.asset.json'
import podcastTileMobile from '../assets/home/podcast-tile-mobile.png.asset.json'
import { Img } from '../components/Img'
import { KnowledgePicture } from '../components/KnowledgePicture'
import {
  feed, problems, FRONT_PILLARS, PILLARS, T, E, articles, howtos, faqs, social,
  hackers, instagram, instagramTop, clip, pretty,
} from '../lib/data'


// the blog's own category taxonomy (name + link on the live blog)
const BLOG_CATEGORIES: [string, string][] = [
  ['Event Releases', 'https://www.biohackers.world/blog?categories=454'],
  ['Health & Wellness', 'https://www.biohackers.world/blog?categories=456'],
  ['Fitness & Recovery', 'https://www.biohackers.world/blog?categories=458'],
  ['Sleep', 'https://www.biohackers.world/blog?categories=459'],
  ['Longevity & Anti-Aging', 'https://www.biohackers.world/blog?categories=460'],
  ['Skin & Body Care', 'https://www.biohackers.world/blog?categories=452'],
  ['Devices', 'https://www.biohackers.world/blog?categories=444'],
  ['Nutrition', 'https://www.biohackers.world/blog?categories=445'],
  ['Cognitive Enhancement', 'https://www.biohackers.world/blog?categories=446'],
  ['Fitness', 'https://www.biohackers.world/blog?categories=447'],
  ['Regenerative', 'https://www.biohackers.world/blog?categories=448'],
  ['Testing & Monitoring', 'https://www.biohackers.world/blog?categories=453'],
]


function Tile({ item, cls }: { item: any; cls: string }) {
  const photo = !!item.img
  return (
    <Link className={`tile ${cls}${photo ? ' tile--photo' : ''}`} data-k={item.k} to={item.u}>
      {/* phone screens carry their own artwork (item.imgMobile): both tiles then
          run image-over-copy, so the wide art is shown whole across the top */}
      {photo && (
        <span className="tile-photo">
          <Img className="tile-photo-desk" src={item.img} maxW={1200} alt="" loading="lazy" decoding="async" />
          {item.imgMobile && <Img className="tile-photo-mob" src={item.imgMobile} maxW={1000} alt="" loading="lazy" decoding="async" />}
        </span>
      )}
      {/* the label shares the headline's line, pushed to the right edge */}
      {item.k === 'episode'
        ? <div className="tile-head tile-head--episode"><h3>{item.t}</h3><span className="episode-numbers">
            <span className="podcast-label">Podcast</span>
            {item.season && <span>Season {item.season}</span>}
            {item.number && <span>Episode {item.number}</span>}
          </span></div>
        : item.kick
        ? <div className="tile-head"><h3>{item.t}</h3><span className="kick" data-k={item.k}>{item.kick}</span></div>
        : <h3>{item.t}</h3>}
      <p>{clip(item.d, 400)}</p>
      {item.k === 'article'
        ? <div className="meta"><span>{item.meta}</span></div>
        : <div className="meta">{item.k === 'episode' && <span className="podcast-label podcast-label--mobile">Podcast</span>}<b>{item.guest || item.meta}</b><span className="episode-duration">{item.duration || ''}</span></div>}
      <Motif kind={item.k} />
    </Link>
  )
}

export default function Home() {
  const heroRef = useHueTracking()
  const [query, setQuery] = useState('')
  const [hubOpen, setHubOpen] = useState(false)
  const navigate = useNavigate()
  const items = feed()
  const used = new Set<string>()
  const take = (pred: (i: any) => boolean, n: number) => {
    const out: any[] = []
    for (const it of items) {
      if (used.has(it.u) || !pred(it)) continue
      out.push(it); used.add(it.u)
      if (out.length === n) break
    }
    return out
  }
  const hero = resolveHero(['lead', 'blog', 'podcast'].map(homeFeature).filter(Boolean), {
    article: items.filter(i => i.k === 'article').map(i => ({ ...i, slug: i.u.split('/').pop() })),
    episode: items.filter(i => i.k === 'episode').map(i => ({ ...i, slug: i.u.split('/').pop() })),
  }, { article: popular('article'), episode: popular('episode') })
  const lead = hero.lead, tileA = hero.blog, tileB = hero.podcast
  for (const item of [lead, tileA, tileB]) if (item) used.add(item.u)
  const startHere = startHereValue(siteSetting('start_here'), problems.map(p => p.slug))
  const brief = take((i) => i.k !== 'entity', 5)
  const latest = [...articles].sort((a, b) => (a.date < b.date ? 1 : -1)).filter((a) => !used.has(`/articles/${a.slug}`)).slice(0, 2)
  const instagramPost = instagramTop(1)[0]

  // explainers: Term of the month (peptides) + three
  const feat = E['peptides']
  const moreTerms = ['fasting-insulin', 'autophagy', 'vo2-max'].map((s) => E[s]).filter(Boolean)

  // pillar sections
  const pillarUsed = new Set<string>()
  const pillarSections = FRONT_PILLARS.map(([slug, label], n) => {
    const t = T[slug]
    const pool = items.filter((i) => (i.topics || []).includes(slug))
    if (pool.length < 2) return null
    pool.sort((a, b) => (a.k === 'entity' ? 1 : 0) - (b.k === 'entity' ? 1 : 0))
    const fresh = pool.filter((i) => !pillarUsed.has(i.u)).length ? pool.filter((i) => !pillarUsed.has(i.u)) : pool
    const leadI = fresh[0], rest = fresh.slice(1, 4);
    [leadI, ...rest].forEach((i) => pillarUsed.add(i.u))
    return (
      <section key={slug} className={'pillar' + (n % 2 ? ' pillar--flip' : '')} style={{ ['--sc' as any]: t.color }}>
        <div className="sec-head"><h3>{t.question}</h3><Link className="topic-cta" to={`/topics/${slug}`}>{label}<IconArrow /></Link></div>
        <div className="spine"><span>{label}</span></div>
        <BalancedStoryGrid><Story item={leadI} size="md" />{rest.map((i) => <Story key={i.u} item={i} size="sm" />)}</BalancedStoryGrid>
      </section>
    )
  })

  const [frontPeople] = useState(() => {
    let previous: string[] = []
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('hub:home-people') || '[]')
      if (Array.isArray(saved)) previous = saved.filter((value): value is string => typeof value === 'string')
    } catch { /* Selection still works when browser storage is unavailable. */ }
    const selected = selectHomePeople(hackers, Math.random, previous)
    try { sessionStorage.setItem('hub:home-people', JSON.stringify(selected.map(person => person.slug))) } catch { /* Storage is optional. */ }
    return selected
  })

  return (
    <div className="home">
      <section className="board on-dark hub-hue" ref={heroRef}>
        <div className="wrap">
        <div className="hub-masthead">
          <h1>Biohacking Hub</h1>
          <HubSectionNav />
          <form role="search" onSubmit={event => { event.preventDefault(); setHubOpen(true) }}
            onFocusCapture={event => { if ((event.target as HTMLElement).tagName === 'INPUT') { (event.target as HTMLElement).blur(); setHubOpen(true) } }}>
            <SearchField label="Search the Hub" placeholder="Search the Hub…" value={query} onChange={v => { setQuery(v); setHubOpen(true) }} />
          </form>
          {hubOpen && <HubSearch initial={query} onClose={() => { setHubOpen(false); setQuery('') }} />}
        </div>
        <div className="bento bento--social">
          <Link className={'tile tile--lead' + (lead.img ? ' tile--photo' : '')} data-k={lead.k} to={lead.u}>
            {lead.img && <span className="tile-photo"><Img src={lead.img} maxW={1600} alt="" loading="lazy" decoding="async" /></span>}
            <span className="kick" data-k={lead.k}>{lead.kick}</span>
            {/* no read time here: the headline gets the tile's full width */}
            <div className="lead-head"><h2>{lead.t}</h2></div>
            <p>{clip(lead.d, 180)}</p>
          </Link>
          <div className="tile tile--problems" id="problems">
            <h3 style={{ fontSize: '1.1rem' }}>{startHere.title}</h3>
            {startHere.body?.trim() && <p>{startHere.body}</p>}
            <div className="prob-chips">{startHere.chips.map(slug => problems.find(p => p.slug === slug)).filter(Boolean).map((p) => <Link key={p.slug} to={`/problems/${p.slug}`}>{p.name}</Link>)}</div>
          </div>
          <div className="tile tile--brief">
            <h3 style={{ fontSize: '1.1rem' }}>Five things to know</h3>
            <ol className="brief">{brief.map((i) => <li key={i.u}><Link to={i.u}>{i.t}</Link><small>{i.kick ? `${i.kick} · ` : ''}{pretty(i.date)}</small></li>)}</ol>
          </div>
          <Tile item={{ ...tileA, img: blogTilePhoto.url, imgMobile: tileA.img || blogTileMobile.url }} cls="tile--a" />
          <Tile item={{ ...tileB, img: podcastTilePhoto.url, imgMobile: tileB.img || podcastTileMobile.url }} cls="tile--b" />
          {instagramPost && (
            <a className="tile tile--instagram" href={instagramPost.permalink} target="_blank" rel="noopener noreferrer" aria-label="View this post on Instagram">
              <span className="instagram-photo">
                <Img src={instagramPost.image} alt={instagramPost.alt || `Post from @${instagram.account.handle}`} decoding="async" width={1638} height={2047} />
              </span>
              <span className="instagram-name" aria-hidden="true"><SocLogo name="Instagram" /></span>
              <div className="instagram-copy">
                <h3>{instagramPost.alt || `Post from @${instagram.account.handle}`}</h3>
                <div className="meta"><span>{pretty(instagramPost.timestamp.slice(0, 10))}</span></div>
              </div>
            </a>
          )}
        </div>
      </div></section>

      <div className="wrap">
        <div className="rail-head" style={{ marginTop: 44 }}>Latest articles <MoreLink to="/blog">All articles</MoreLink></div>
        <div className="grid g2" style={{ marginTop: 4 }}>{latest.map((a) => <ArticleCard key={a.slug} slug={a.slug} />)}</div>
      </div>

      <div className="wrap">
        <div className="rail-head rail-head--terms" style={{ marginTop: 30 }}>Top terms <MoreLink to="/knowledge-base">Knowledge base</MoreLink></div>
        <div className="explainers">
          {feat && (
            <Link className="explainer explainer--feature" to={`/knowledge/${feat.slug}`}>
              <KnowledgePicture entry={feat} className="home-entry-picture" />
              <div className="home-entry-copy">
              <span className="kick" data-k="entity">Term of the month</span>
              <span className="term"><span className="term-name">{feat.name}</span><Tag kind={feat.type} /></span><p>{feat.summary}</p>
              </div>
            </Link>
          )}
          {moreTerms.map((e) => (
            <Link key={e.slug} className="explainer" to={`/knowledge/${e.slug}`}>
              <KnowledgePicture entry={e} className="home-entry-picture" />
              <div className="home-entry-copy">
              <span className="term"><span className="term-name">{e.name}</span><Tag kind={e.type} /></span><p>{clip(e.summary, 105)}</p>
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
          <p className="q" style={{ color: 'rgba(255,255,255,.5)' }}>Posts from @{instagram.account.handle}{instagram.account.followers ? ` · ${instagram.account.followers} followers` : ''}</p>
          <MoreLink href={instagram.account.url}>Follow on Instagram</MoreLink>
        </div>
        <div className="igrid">
          {instagramTop(4).map((p, i) => (
            <a key={i} className="ig" href={p.permalink} rel="noopener">
              <span className="ig-media"><Img src={p.image} alt={p.alt || ''} loading="lazy" decoding="async" /></span>
              <span className="ig-body"><span className="ig-kind">{p.media_type === 'REELS' ? 'Reel' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carousel' : 'Post'}</span><span className="ig-date">{pretty(p.timestamp.slice(0, 10))}</span></span>
            </a>
          ))}
        </div>
      </div></section>

      <div className="wrap">
        <section className="sec" style={{ ['--sc' as any]: 'var(--indigo)' }}>
          <div className="sec-head"><h2>Top biohackers</h2><p className="q">The people shaping the field</p><MoreLink to="/biohackers">All profiles</MoreLink></div>
          <div className="pgrid" style={{ paddingBottom: 30 }}>
            {frontPeople.map((b) => {
              const focus = (b.focus || []).filter((x: string) => x in E)
              return (
                <article key={b.slug} className="pcard">
                  <Link className="pcard-link" to={`/biohackers/${b.slug}`}>
                    <span className="pcard-media">
                      <PersonPhoto b={b} cls="pcard-photo" />
                      <span className="pcard-more">
                        <span className="pcard-summary">{clip(b.known || b.summary, 190)}</span>
                        {focus.length > 0 && <span className="pcard-focus">{focus.map((x: string) => <span key={x}>{E[x].name}</span>)}</span>}
                        <span className="pcard-cta">View full profile<IconArrow /></span>
                      </span>
                    </span>
                    <span className="pcard-body"><h3 className="pcard-name">{b.name}</h3><span className="pcard-title">{b.title}</span></span>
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
              <Link key={h.slug} className="howto" to={guideUrl(h.slug)}>
                <KnowledgePicture entry={h} className="home-entry-picture" />
                <div className="home-entry-copy">
                <span className="n">{h.steps}<small>{h.steps === 1 ? 'step' : 'steps'}</small></span><h3>{h.title}</h3><p>{clip(h.excerpt, 90)}</p><div className="meta">{h.time}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head"><h2>Common questions</h2><p className="q">Straight answers to what people ask most</p><MoreLink to="/faq">All FAQ</MoreLink></div>
          <div className="faqs" style={{ paddingBottom: 30 }}>
            <FaqList items={faqs.slice(0, 6).map(f => ({ q: f.q, a: f.a, topic: 'Getting started', entities: f.entities || [] }))} />
          </div>
        </section>

        <section className="sec" style={{ ['--sc' as any]: 'var(--ink)' }}>
          <div className="sec-head"><h2>Social</h2><p className="q">Connect with the community wherever you already are</p><MoreLink to="/social">All platforms</MoreLink></div>
          <div className="social" style={{ paddingBottom: 30 }}>
            {social.map((s) => (
              <a key={s.name} className="soc" href={s.url}><span className="soc-head"><SocLogo name={s.name} /><b>{s.name}</b></span><i>{s.handle}</i><span>{s.blurb}</span></a>
            ))}
          </div>
        </section>
      </div>

    </div>
  )
}
