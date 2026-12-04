// Top navigation, page-head hero and footer — ported from build.py's header()/
// footer() plus the nav-scroll and cursor-lit-grid behaviour from hub.js.
import { useEffect, useRef, useState, ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PRODUCT_NAV, SUB_CHANNELS, BRAND_URL, ACADEMY_URL, TICKETS_URL, topics } from '../lib/data'
import { TnArrow, IconClose, IconSearch } from './icons'
import { recordTrail } from './ui'
import { searchRoute } from '../lib/searchRoute'
import { HubSearch } from './HubSearch'
import navLogo from '../assets/sales-nav-logo.png.asset.json'
import { Img } from './Img'
import { Button } from './controls'

const isInternal = (href: string) => href.startsWith('/')
const NavLink = ({ href, label, active }: { href: string; label: string; active?: boolean }) =>
  isInternal(href)
    ? <Link to={href} {...(active ? { 'aria-current': 'page' as const } : {})}>{label}</Link>
    : <a href={href}>{label}</a>

// Shared chapter links in the homepage masthead and the subpage header.
export function HubSectionNav({ activeHref }: { activeHref?: string }) {
  return (
    <nav className="hub-section-nav" aria-label="Biohacking Hub sections">
      {SUB_CHANNELS.map(([href, label]) => <Link key={href} to={href} aria-current={activeHref === href ? 'page' : undefined}>{label}</Link>)}
    </nav>
  )
}

export function TopNav() {
  const { pathname } = useLocation()
  useEffect(() => { recordTrail(pathname) }, [pathname])
  const [open, setOpen] = useState(false)
  const [subOpen, setSubOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [navQuery, setNavQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const subToggleRef = useRef<HTMLButtonElement>(null)
  const blogArea = pathname === '/blog' || pathname.startsWith('/articles/')
  const { search } = useLocation()
  const isFaq = pathname === '/knowledge-base' && new URLSearchParams(search).get('type') === 'faq'
  const active = (isFaq ? SUB_CHANNELS.find(([h]) => h.includes('type=faq')) : undefined) ?? SUB_CHANNELS.find(([href]) => pathname === href || pathname.startsWith(href + '/'))
    ?? (pathname.startsWith('/articles/') ? SUB_CHANNELS[0] : pathname.startsWith('/knowledge/') || pathname.startsWith('/topics/') ? SUB_CHANNELS.find(([h]) => h === '/knowledge-base') : undefined)
  useEffect(() => { setOpen(false); setSubOpen(false) }, [pathname])

  useEffect(() => {
    let lastY = window.scrollY
    let fillFrame = 0
    let trackUntil = 0
    const updateFill = () => {
      const row = headerRef.current?.querySelector('.hub-nav-sub-row')
      const band = document.querySelector('#main > .page-head, #main > .board, #main > .home > .board')
      if (row instanceof HTMLElement) {
        const rect = row.getBoundingClientRect()
        const bottom = band instanceof HTMLElement ? band.getBoundingClientRect().bottom : 0
        row.style.setProperty('--hub-nav-clear-height', `${Math.max(0, Math.min(rect.height, bottom - rect.top))}px`)
      }
      fillFrame = performance.now() < trackUntil ? requestAnimationFrame(updateFill) : 0
    }
    const onScroll = () => {
      const header = headerRef.current
      if (!header) return
      header.classList.toggle('is-condensed', window.scrollY > 40)
      // scrolling down slides the brand bar up behind the Hub row; scrolling up brings it back
      const y = window.scrollY, dy = y - lastY
      if (y <= 40) header.classList.remove('is-top-hidden')
      else if (dy > 4) header.classList.add('is-top-hidden')
      else if (dy < -4) header.classList.remove('is-top-hidden')
      lastY = y
      const bar = header.querySelector('.hub-nav-bar')
      if (bar instanceof HTMLElement) header.style.setProperty('--top-shift', `${bar.offsetHeight + 10}px`)
      // the bar only needs its own fill once the dark heading band has scrolled
      // out from behind it — over the band it stays transparent so the band reads whole
      const band = document.querySelector('#main > .page-head, #main > .board, #main > .home > .board')
      const bandBottom = band instanceof HTMLElement ? band.getBoundingClientRect().bottom : -Infinity
      const spacer = document.querySelector('.tn-spacer')
      const spacerBottom = spacer instanceof HTMLElement ? spacer.getBoundingClientRect().bottom : 0
      header.classList.toggle('is-over-band', Math.max(bandBottom, spacerBottom) > header.getBoundingClientRect().bottom + 8)
      const range = document.documentElement.scrollHeight - window.innerHeight
      header.style.setProperty('--nav-progress', String(range > 0 ? Math.max(.02, Math.min(1, window.scrollY / range)) : 1))
      trackUntil = performance.now() + 400
      if (!fillFrame) fillFrame = requestAnimationFrame(updateFill)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(fillFrame) }
  }, [pathname])

  useEffect(() => {
    if (!open && !subOpen) return
    const startY = window.scrollY
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false); setSubOpen(false)
        if (subOpen) subToggleRef.current?.focus()
        else toggleRef.current?.focus()
      }
    }
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) { setOpen(false); setSubOpen(false) }
    }
    const scroll = () => { if (Math.abs(window.scrollY - startY) > 60) { setOpen(false); setSubOpen(false) } }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', outside)
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('scroll', scroll)
    }
  }, [open, subOpen])

  const ring = <svg className="hub-nav-ring" aria-hidden="true"><rect x=".5" y=".5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="16" fill="none" pathLength="1" /></svg>

  return (
    <>
      {searchOpen && <HubSearch initial={navQuery} onClose={() => { setSearchOpen(false); (document.activeElement as HTMLElement | null)?.blur() }} />}
      <header className="hub-nav" ref={headerRef} onMouseEnter={() => { if (closeTimer.current) clearTimeout(closeTimer.current) }} onMouseLeave={() => { if (isTablet()) { closeTimer.current = setTimeout(() => { setOpen(false); setSubOpen(false) }, 350) } }}>
        <div className="hub-nav-bar">
          <Link className="hub-nav-brand" to="/" aria-label="Biohacking Hub home">
            <Img src={`https://id-preview--${navLogo.project_id}.lovable.app${navLogo.url}`} alt="Biohackers World" />
          </Link>
          <nav className="hub-nav-links hub-nav-primary" aria-label="Biohackers World">
            {PRODUCT_NAV.map(([label, href]) => <NavLink key={href} href={href} label={label} active={href === '/'} />)}
          </nav>
          <button ref={toggleRef} className="hub-nav-toggle" type="button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls="hub-navigation-menu" onMouseEnter={() => { if (isTablet()) setOpen(true) }} onClick={() => setOpen(value => !value)}>
            {ring}<span className="hub-nav-current">{active?.[1] ?? 'Menu'}</span>
            {open ? <IconClose /> : <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 6h12M4 10h12M4 14h12" /></svg>}
          </button>
          <a className="hub-nav-cta" href={TICKETS_URL}>Buy Tickets<TnArrow /></a>
        </div>
        {pathname !== '/' && pathname !== '/podcast' && pathname !== '/blog' && pathname !== '/biohackers' && pathname !== '/knowledge-base' && <div className="hub-nav-sub">
          <div className="hub-nav-sub-row">
          <HubSectionNav activeHref={active?.[0]} />
          <Button className="hub-nav-integrated-search" aria-label="Search" title="Search" onClick={() => setSearchOpen(true)}><IconSearch /><span>Search</span></Button>
          </div>
        </div>}
        {open && <div id="hub-navigation-menu" className="hub-nav-menu">
          <nav className="hub-nav-menu-group" aria-label="Biohackers World pages">
            {PRODUCT_NAV.map(([label, href]) => <NavLink key={href} href={href} label={label} active={href === '/'} />)}
          </nav>
          <nav className="hub-nav-menu-group" aria-label="Hub pages">
            {SUB_CHANNELS.map(([href, label]) => <Link key={href} to={href} onClick={() => setOpen(false)} aria-current={active?.[0] === href ? 'page' : undefined}>{label}{active?.[0] === href && <span className="hub-nav-dot" aria-hidden="true" />}</Link>)}
          </nav>
        </div>}
      </header>
      <div className="tn-spacer" aria-hidden="true" />
    </>
  )
}

// Shared pointer-following hue for heading bands and the homepage board.
export function useHueTracking() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const head = ref.current
    if (!head) return
    let frame = 0, pending: { x: number; y: number } | null = null
    const apply = () => { frame = 0; if (!pending) return; head.style.setProperty('--mx', pending.x + 'px'); head.style.setProperty('--my', pending.y + 'px') }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = head.getBoundingClientRect()
      pending = { x: e.clientX - r.left, y: e.clientY - r.top }
      head.classList.add('is-lit')
      if (!frame) frame = requestAnimationFrame(apply)
    }
    const leave = () => head.classList.remove('is-lit')
    head.addEventListener('pointermove', move)
    head.addEventListener('pointerleave', leave)
    return () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerleave', leave); if (frame) cancelAnimationFrame(frame) }
  }, [])
  return ref
}

export function PageHead({ accent, title, lede, children, compact = false }: {
  accent?: string; crumbs?: [string, string | null][]; title?: string; lede?: string; children?: ReactNode; compact?: boolean
}) {
  const ref = useHueTracking()
  return (
    <section className={`page-head hub-hue${compact ? ' page-head--compact' : ''}`} ref={ref} style={accent ? { ['--sc' as any]: accent } : undefined}>
      <div className="wrap">
        {title && <h1 className="display">{title}</h1>}
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link className="brand" to="/" style={{ marginBottom: 16 }}>
              <Img className="brand-logo" src="/assets/logo.svg" alt="Biohackers World" />
              <span className="brand-name">Biohacking Hub</span>
            </Link>
            <p style={{ fontSize: '.88rem', lineHeight: 1.6, maxWidth: '34ch', margin: 0 }}>
              A connected knowledge platform for biohacking, longevity and health optimisation — organised around your questions, not our content formats.
            </p>
          </div>
          <div><h5>Knowledge</h5>
            <Link to="/knowledge-base">Knowledge Base</Link>
            <Link to="/search">Search the Hub</Link>
            <Link to="/blog">Articles</Link>
            <Link to="/podcast">Podcast</Link>
            <Link to="/about">How the Hub works</Link>
          </div>
          <div><h5>Topics</h5>{topics.map((t) => <Link key={t.slug} to={`/topics/${t.slug}`}>{t.name}</Link>)}</div>
          <div><h5>Biohackers World</h5>
            <a href={`${BRAND_URL}/events`}>Conferences</a>
            <a href={ACADEMY_URL}>Academy</a>
            <a href={`${BRAND_URL}/community`}>Community</a>
            <a href={`${BRAND_URL}/shop`}>Biohack Store</a>
            <Link to="/blog">Blog</Link>
            <a href={`${BRAND_URL}/about-us`}>About Us</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© 2026 Biohackers World. All rights reserved.</span>
          <span>Educational content only — not medical advice.</span>
        </div>
      </div>
    </footer>
  )
}

// Tablet widths open folded menus on hover; phones keep tap-to-open.
const isTablet = () => window.matchMedia('(min-width: 600px) and (max-width: 1199px)').matches
