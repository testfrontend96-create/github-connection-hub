import { useHueTracking } from '../components/chrome'
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from '@/lib/hubRouter'
import { PageHead } from '../components/chrome'
import { Mention, ArticleCard } from '../components/ui'
import { SocLogo } from '../components/social'
import { A, E, T, ACADEMY_URL, pretty, articles, faqs } from '../lib/data'
import { articleTopic } from '../lib/browsing'
import { sentenceCase } from '../lib/sentenceCase'
import { events } from '../lib/data'
import { submitEntry, trackView } from '../lib/remote'
import { useEffect } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import NotFound from './NotFound'
import { Img } from '../components/Img'
import { imageSrc } from '../lib/images'
import { readArticlePreview } from '../lib/articlePreview'
import { rankArticleTags } from '../lib/articleTagRelevance'
import { ArticleTags } from '../components/ArticleTags'
import { trackFaqOpen } from '../lib/faqTracking'
import { embeddedNewsletterLocation, newsletterEntry } from '../lib/newsletterLocation'
import { SIGNUP_TRAP_FIELD, signupSpamReason } from '../lib/newsletterSpam'

// Full article bodies pulled from biohackers.world, keyed by slug. Articles
// without one fall back to the short body in articles.json. Admin edits store
// a `detail` object on the article that overrides the built-in body.
const articleRoute = getRouteApi('/_public/articles/$slug')
// The lists carry only a saved body's byline and intro; the route loader supplies the whole of it (`saved`).
const detailFor = (slug: string, base: any, saved: any) => {
  const edit = saved || A[slug]?.['detail']
  return edit ? { ...(base || {}), ...edit } : base
}

// Minimal inline markdown: [text](url) and **bold**, including bold inside a link.
function Inline({ text }: { text: string }) {
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g
  let last = 0, m: RegExpExecArray | null, i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1]) out.push(<a key={i++} href={m[2]} target="_blank" rel="noopener"><Inline text={m[1]} /></a>)
    else out.push(<strong key={i++}>{m[3]}</strong>)
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return <>{out}</>
}

const MailIcon = () => <span className="soc-logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5" /><path d="m3 6 9 7 9-7" /></svg></span>

function Share({ title, url }: { title: string; url: string }) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title)
  const links: [string, string, ReactNode][] = [
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, <SocLogo name="Facebook" />],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, <SocLogo name="LinkedIn" />],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${t}`, <SocLogo name="Reddit" />],
    ['X', `https://twitter.com/intent/tweet?url=${u}&text=${t}`, <SocLogo name="X" />],
    ['Email', `mailto:?subject=${t}&body=${u}`, <MailIcon />],
  ]
  return (
    <div className="art-share">
      <span className="art-share-label">Share</span>
      <div className="art-share-row">
        {links.map(([n, href, icon]) => <a key={n} href={href} target="_blank" rel="noopener" aria-label={`Share on ${n}`} title={n}>{icon}</a>)}
      </div>
    </div>
  )
}

/** Off-screen field that people never see; automated form fillers complete it and give themselves away. */
function SignupTrap() {
  return <div className="art-news-trap" aria-hidden="true"><input type="text" name={SIGNUP_TRAP_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" /></div>
}

function useNewsletterSignup(formLocation: string) {
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submit = async (fields: Record<string, string>, trap = '') => {
    if (pending) return
    const spam = signupSpamReason(fields['email'] || '', trap)
    // A filled trap field means an automated form filler: look successful, save nothing.
    if (spam === 'trap') { setDone(true); return }
    if (spam) { setError('Please enter a real email address.'); return }
    setPending(true)
    setError('')
    try {
      await submitEntry('newsletter', newsletterEntry(fields, location.pathname, formLocation))
      setDone(true)
    } catch {
      setError('Your sign-up could not be saved. Please try again.')
    } finally {
      setPending(false)
    }
  }
  return { done, pending, error, submit }
}

function NewsletterTeaser({ formLocation = 'Top of article' }: { formLocation?: string }) {
  const { done, pending, error, submit } = useNewsletterSignup(formLocation)
  return (
    <div className="art-news art-news--quick" ref={useHueTracking() as any}>
      <div>
        <p>Latest articles and research to your inbox</p>
      </div>
      {done ? <p className="art-news-done" role="status">You've successfully subscribed!</p> :
      <form className="art-news-quick" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const email = (f.get('email') as string || '').trim().slice(0, 255); void submit({ email }, String(f.get(SIGNUP_TRAP_FIELD) || '')) }}>
        <input type="email" name="email" required maxLength={255} aria-label="Email" placeholder="Your email" />
        <SignupTrap />
        <button type="submit" className="art-news-jump" disabled={pending}>{pending ? 'Subscribing…' : 'Subscribe'}</button>
        {error && <p role="alert">{error}</p>}
      </form>}
    </div>
  )
}

function Newsletter() {
  const { done, pending, error, submit: save } = useNewsletterSignup('Bottom of article')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const v = (k: string) => String(f.get(k) || '').trim().slice(0, 255)
    void save({ firstName: v('firstname'), lastName: v('lastname'), email: v('user_email'), phone: v('phone') }, v(SIGNUP_TRAP_FIELD))
  }
  return (
    <div className="art-news art-news--full" id="subscribe" ref={useHueTracking() as any}>
      <div className="art-news-intro">
        <h3>Subscribe to our blog!</h3>
        <p>Get the latest articles, research, and biohacking updates right to your inbox.</p>
        {!done && <button type="submit" form="art-subscribe-form" disabled={pending}>{pending ? 'Subscribing…' : 'Subscribe'}</button>}
        {error && <p role="alert">{error}</p>}
      </div>
      {done ? <p className="art-news-done">You've successfully subscribed!</p> : (
        <form id="art-subscribe-form" onSubmit={submit}>
          <label><span>First name*</span><input type="text" name="firstname" required autoComplete="given-name" /></label>
          <label><span>Last name*</span><input type="text" name="lastname" required autoComplete="family-name" /></label>
          <label><span>Email*</span><input type="email" name="user_email" required autoComplete="email" /></label>
          <label><span>Phone number (optional)</span><input type="tel" name="phone" autoComplete="tel" /></label>
          <SignupTrap />
        </form>
      )}
    </div>
  )
}

const EV_TONE: Record<string, string> = { 'Miami, FL': 'miami', 'San Francisco, CA': 'sf', 'Chicago, IL': 'chi', 'Los Angeles, CA': 'la' }

function Events() {
  const track = useRef<HTMLDivElement>(null)
  const go = (dir: number) => {
    const el = track.current
    if (!el) return
    const card = el.firstElementChild as HTMLElement | null
    el.scrollBy({ left: dir * ((card?.offsetWidth || 300) + 20), behavior: 'smooth' })
  }
  return (
    <section className="art-events" aria-labelledby="art-events-h">
      <div className="art-events-head">
        <div>
          <h2 id="art-events-h" className="art-events-title">Upcoming events</h2>
          <p className="art-events-sub">Join one of our health &amp; wellness events in your city!</p>
        </div>
        <div className="art-events-nav">
          <button type="button" aria-label="Previous events" onClick={() => go(-1)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <button type="button" aria-label="Next events" onClick={() => go(1)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        </div>
      </div>
      <div className="art-events-track" ref={track}>
        {events.map((ev: any) => (
          <a key={ev.url} className={`art-event art-event--${EV_TONE[ev.city] || 'miami'}`} href={ev.url} target="_blank" rel="noopener" style={{ ['--ev-img' as any]: `url("${imageSrc(ev.bg)}")` }}>
            <Img className="art-event-logo" src={ev.logo} alt={`${ev.name} event logo`} loading="lazy" />
            <span className="art-event-strip"><b>{ev.city}</b><b>{ev.dates}</b></span>
            <span className="art-event-cta">Buy tickets</span>
          </a>
        ))}
      </div>
    </section>
  )
}

function Academy() {
  return (
    <section className="art-academy" aria-labelledby="art-academy-h">
      <div className="art-academy-copy">
        <h2 id="art-academy-h" className="art-academy-title">Longevity Science Academy</h2>
        <p className="art-academy-lede">Become a <em>Trusted Guide</em> in Health Optimization &amp; <em>Longevity</em></p>
        <div className="art-academy-stats"><div><b>6</b><span>months</span></div><div><b>14</b><span>modules</span></div></div>
        <p className="art-academy-text">A world-class coaching certification in longevity science, optimal health and applied biohacking — designed to help you build the knowledge, confidence and practical skills to coach others towards the healthiest, most thriving version of themselves.</p>
        <a className="art-academy-cta" href={ACADEMY_URL} target="_blank" rel="noopener">Enroll now <span aria-hidden="true">→</span></a>
      </div>
      <a className="art-academy-lead" href={ACADEMY_URL} target="_blank" rel="noopener">
        <Img src="https://www.biohackers.world/wp-content/uploads/2026/10/Dr.-Mark-Atkinson-Lead-Instructor-optimized.png" alt="Dr. Mark Atkinson" loading="lazy" />
        <span className="art-academy-lead-copy"><small className="art-academy-ledby">Led by</small><b>Dr. Mark Atkinson</b><small>MBBS · FRSPH · Chief Instructor</small></span>
      </a>
    </section>
  )
}

// Another article featured inside the body.
function ArticleEmbed({ slug }: { slug: string }) {
  const a = A[slug]
  if (!a) return null
  return (
    <Link className="art-card" to={`/articles/${slug}`}>
      {a['image'] && <Img className="art-card-img" src={a['image']} alt="" loading="lazy" />}
      <span className="art-card-copy">
        <span className="art-card-kicker">{articleTopic(a, T)} · {a['readTime']} min read</span>
        <b className="art-card-title">{a['title']}</b>
        {a['excerpt'] && <span className="art-card-text">{a['excerpt']}</span>}
        <span className="art-card-cta">Read the full article <span aria-hidden="true">→</span></span>
      </span>
    </Link>
  )
}

export function Block({ b, start, newsletterLocation = 'In page content' }: { b: any; start?: number | undefined; newsletterLocation?: string | undefined }) {
  if (typeof b.text === 'string' && /^\s*how to start\s*:/i.test(b.text)) {
    return <div className="answer-box art-highlights art-howto"><p className="eyebrow">How to start</p><p><Inline text={b.text.replace(/^\s*how to start\s*:\s*/i, '').replace(/^./, (c: string) => c.toUpperCase())} /></p></div>
  }
  if (b.t === 'note' && b.label) return <div className="answer-box art-highlights art-howto"><p className="eyebrow">{b.label}</p><p><Inline text={b.text} /></p></div>
  switch (b.t) {
    case 'h2': return <h2 id={b.id}>{sentenceCase(b.text)}</h2>
    case 'h3': return <h3>{b.text}</h3>
    case 'p': return <p><Inline text={b.text} /></p>
    case 'ul': return <ul>{b.items.map((x: string, i: number) => <li key={i}><Inline text={x} /></li>)}</ul>
    case 'ol': return <ol start={start}>{b.items.map((x: string, i: number) => <li key={i}><Inline text={x} /></li>)}</ol>
    case 'note': return <blockquote className="art-note"><Inline text={b.text} /></blockquote>
    case 'img': {
      const img = <Img className="art-img" src={b.src} alt={b.alt || ''} loading="lazy" />
      return b.caption ? <figure className="art-figure">{img}<figcaption>{b.caption}</figcaption></figure> : img
    }
    case 'newsletter': return <NewsletterTeaser formLocation={newsletterLocation} />
    case 'article': return <ArticleEmbed slug={b.slug} />
    case 'h4': return <h3>{b.text}</h3>
    case 'table': return <div className="art-table"><table><tbody>{b.rows.map((r: string[], i: number) => <tr key={i}>{r.map((c, j) => i === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
    case 'video': return <div className="art-video"><iframe src={`https://www.youtube-nocookie.com/embed/${b.id}`} title="Video" loading="lazy" allowFullScreen /></div>
    case 'events': return <Events />
    case 'academy': return <Academy />
    default: return null
  }
}

function Faq({ items }: { items: { q: string; a: string }[] }) {
  if (!items.length) return null
  return (
    <section className="art-faq" aria-labelledby="art-faq-h">
      <h2 id="art-faq-h">Frequently asked questions</h2>
      {items.map((f, i) => (
        <details key={i} className="art-faq-item" open={i === 0}>
          <summary onClick={event => { if (!(event.currentTarget.parentElement as HTMLDetailsElement).open) trackFaqOpen(f.q) }}>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </section>
  )
}

// Related = most shared topics/entities, newest first.
function related(a: any) {
  const score = (b: any) => (b.topics || []).filter((t: string) => (a.topics || []).includes(t)).length * 2 + (b.entities || []).filter((t: string) => (a.entities || []).includes(t)).length
  return articles.filter((b) => b['slug'] !== a.slug).map((b) => [score(b), b] as const)
    .sort((x, y) => y[0] - x[0] || (x[1]['date'] < y[1]['date'] ? 1 : -1)).slice(0, 3).map(([, b]) => b)
}

import ExampleHighlight, { useExampleParam } from '../components/ExampleHighlight'
import { useHydrated } from '../lib/hydration'

export default function Article() {
  const { slug } = useParams()
  const { detail: builtIn, saved } = articleRoute.useLoaderData()
  const [search] = useSearchParams()
  const previewId = search.get('preview')
  // The preview is saved in this browser tab only, so it is read once the page has taken over from the server copy.
  const hydrated = useHydrated()
  const preview = hydrated && previewId && slug ? readArticlePreview(sessionStorage, previewId, slug) : null
  const exampleParam = useExampleParam()
  const topRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const top = topRef.current
    const main = top?.parentElement
    if (!top || !main) return
    const hero = top.querySelector('.art-hero-img')
    const eventsSection = main.querySelector('.art-events')
    const update = () => {
      if (hero) main.style.setProperty('--article-image-height', `${hero.getBoundingClientRect().height}px`)
      if (eventsSection) main.style.setProperty('--article-promo-height', `${eventsSection.getBoundingClientRect().height}px`)
    }
    const observer = new ResizeObserver(update)
    if (hero) observer.observe(hero)
    if (eventsSection) observer.observe(eventsSection)
    update()
    return () => {
      observer.disconnect()
      main.style.removeProperty('--article-image-height')
      main.style.removeProperty('--article-promo-height')
    }
  }, [slug])
  useEffect(() => { if (!previewId && slug && A[slug]) trackView('article', slug) }, [slug, previewId])
  useEffect(() => {
    if (!previewId) return
    const previousTitle = document.title
    document.title = `Preview — ${preview?.article['title'] || 'Article'}`
    const meta = document.createElement('meta')
    meta.name = 'robots'; meta.content = 'noindex, nofollow, noarchive'
    document.head.appendChild(meta)
    return () => { meta.remove(); document.title = previousTitle }
  }, [previewId, preview?.article['title']])
  const a = previewId ? preview?.article : slug ? A[slug] : undefined
  if (!a) return <NotFound />
  const d = previewId ? { ...(builtIn || {}), ...(a['detail'] || {}) } : detailFor(a['slug'], builtIn || undefined, saved)
  const ents = rankArticleTags(a, d, E)
  const toc = d ? (d.blocks || []).filter((b: any) => b.t === 'h2') : []
  const author = d?.author || { name: 'Biohackers World', role: 'Editorial team' }
  const url = a['sourceUrl'] || `https://www.biohackers.world/hub/articles/${a['slug']}`
  const paras: string[] = d ? [] : (a['body'] || [a['excerpt'] || ''])
  const intro = d ? d.intro : paras[0]
  const rest = d ? null : paras.slice(1)
  // Article's own question headings; topped up with general Hub questions.
  const own = d?.faq || []
  const faqItems = [...own, ...faqs.filter((f) => !own.some((o: any) => o.q === f['q']))].slice(0, Math.max(own.length, 4)).slice(0, 6)

  return (
    <>
      <PageHead compact crumbs={[['Hub', '/'], ['Blog', '/blog'], ['Article', null]]} />
      <section className="section art-top" ref={topRef}><div className="wrap">
        <div className="art-hero">
          <div className="art-hero-title">
            <div>
              <h1 className="display">{a['title']}</h1>
              {ents.length > 0 && <ArticleTags slugs={ents} />}
            </div>
            <Share title={a['title']} url={url} />
          </div>
          {a['image'] && <Img className="art-hero-img" src={a['image']} alt="" />}
        </div>
        <div className="art-meta">
          <div className="art-meta-author">
            {author.image ? <Img src={author.image} alt="" /> : <span className="art-meta-avatar" aria-hidden="true">{author.name[0]}</span>}
            <div><b>{author.name}</b><span>{author.role}</span></div>
          </div>
          <div><b>{articleTopic(a, T)}</b><span>Topic</span></div>
          <div><b>{a['date'] ? pretty(a['date']) : '—'}</b><span>Published</span></div>
          <div><b>{a['readTime']} min read</b><span>{toc.length ? `${toc.length} sections` : 'Reading time'}</span></div>
        </div>
      </div></section>

      <section className="section art-body"><div className="wrap">
        <div className="entity-layout art-layout">
          <article className="prose" onSubmitCapture={previewId ? e => { e.preventDefault(); e.stopPropagation() } : undefined}>
            {intro && String(intro).split(/\n\n+/).map((t: string, i: number) => <p key={i} className="art-intro"><Inline text={t} /></p>)}
            {!(d?.hideTeaser || d?.blocks?.some((b: any) => b.t === 'newsletter')) && <NewsletterTeaser />}
            {d?.highlights?.length > 0 && (
              <div className="answer-box art-highlights"><p className="eyebrow">Highlights</p>
                <ul>{d.highlights.map((h: string, i: number) => <li key={i}>{h}</li>)}</ul>
              </div>
            )}
            {d ? numberBlocks(d.blocks || []).map(([b, start]: [any, number | undefined], i: number) => <Fragment key={i}><Block b={b} start={start} newsletterLocation={embeddedNewsletterLocation(d.blocks || [], i)} /></Fragment>) : (<>
              {rest?.map((p, i) => <Block key={i} b={{ t: 'p', text: p }} />)}
              <Events />
              <Academy />
            </>)}
            {ents.length > 0 && <div className="mentions" style={{ marginTop: 28 }}>{ents.map((s: string) => <Mention key={s} slug={s} />)}</div>}
            <Faq items={faqItems} />
          </article>
          <aside className="side">
            {toc.length > 0 && (
              <div className="art-toc"><span className="art-share-label">In this article</span>
                <ol>{toc.map((h: any) => <li key={h.id}><a href={`#${h.id}`}>{sentenceCase(h.text)}</a></li>)}</ol>
              </div>
            )}
          </aside>
        </div>
      </div></section>

      <section className="section art-bottom" onSubmitCapture={previewId ? e => { e.preventDefault(); e.stopPropagation() } : undefined}><div className="wrap">
        <Newsletter />
        <div className="rail-head art-related-head">Related articles</div>
        <div className="grid g3 art-related">{related(a).map((b) => <ArticleCard key={b['slug']} slug={b['slug']} />)}</div>
      </div></section>
      <ExampleHighlight example={exampleParam} />
    </>
  )
}

// Scraped lists often arrive as one single-item <ol> per section; keep a running number until the next h2.
export function numberBlocks(blocks: any[]): [any, number | undefined][] {
  let n = 0
  return blocks.map(b => {
    if (b.t === 'h2') n = 0
    if (b.t !== 'ol') return [b, undefined]
    const start = n + 1
    n += b.items.length
    return [b, start]
  })
}
