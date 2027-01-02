// Biohacking Hub administration — layout, hierarchy and access rules follow the
// Sales (Invited Only) admin: Google sign-in, company-domain admins, email overrides.
import { useCallback, useRef, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, useSearchParams } from '@/lib/hubRouter'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../integrations/supabase/client'
import { lovable } from '../integrations/lovable/index'
import { createLovableAuth } from '@lovable.dev/cloud-auth-js'
import { KINDS, upgradeRows, defaultContentVisibility, type Kind } from '../lib/contentKinds'
import { mergeRows, keyOf } from '../lib/overrides'
import type { ContentRow, HomeFeature } from '../lib/remote'
import { builtInDetail } from './articleDetailsAll'
import { provideWholeEntries } from './entryDetailsAll'
import { mergeArticleDetail } from '../lib/articleDetailMerge'
import { KIND_DEFS, getPath, setPath, type KindDef } from './schemas'
import { FieldInput, Modal } from './fields'
import { MentionAssist } from './MentionAssist'
import { EpisodeTagAssist } from './EpisodeTagAssist'
import { EpisodeTagReview } from './EpisodeTagReview'
import { I } from './icons'
import { DraftProvider, useDrafts } from './Drafts'
import { overlayRows } from './draftState'
import { History, changeTypes } from './History'
import { Analytics } from './Analytics'
import { TrackingControls } from './TrackingControls'
import { TrafficLog } from './TrafficLog'
import { PagePerformance } from './PagePerformance'
import { askDelete, ConfirmHost } from './Confirm'
import { resolveHero, resolveSocialHero, startHereValue, heroLayoutValue, type HeroLayout, type StartHere, type SocialHeroSelection } from '../lib/homeSelection'
import { setAdminRole, adminRole, canManageTeam, canViewCounts, type AdminRole } from './role'
import { ADMIN_RETURN_KEY, hubPath } from '../lib/hubAddress'
import { oauthBrokerFor } from '../lib/oauthBroker'
import { openArticlePreview, prepareArticle } from '../lib/articlePreview'
import ExampleDialog from './ExampleDialog'
import { DEFAULT_INBOX_KIND, inboxEntryVisible, pendingCountAfterToggle } from './inboxCount'
import { adminSortOptions, sortAdminArticles, type ArticleSort } from './articleSort'
import { contentFilterCounts, DEFAULT_CONTENT_FILTER, matchesContentFilter, type ContentFilter } from './contentFilter'
import { INITIAL_INSTAGRAM_LIMIT, INSTAGRAM_EXPAND_SIZE, nextInstagramLimit } from './instagramPagination'
import { featureChooserFromParams, featureChooserParams } from './featureChooser'
import { adminTabFromParams, adminTabParams, type AdminTab } from './navigation'
import { formatTimeStatistic, formatViewStatistic, hasUsageStats, medianUsageTimes } from './usageStats'
import { AdminSearch } from './AdminSearch'
import { popularSections } from './popularSections'
import { sortSocialPlatforms, moveSocialPlatform, dragSocialPlatform } from '../lib/socialOrder'
import { H, instagram, instagramTop } from '../lib/data'

provideWholeEntries()

const OWNER = 'mykyta.b@biohackers.world'
const saved = () => window.dispatchEvent(new Event('hub-admin-saved'))

/* ---------------- access ---------------- */

type Access = { session: Session | null; ready: boolean; isAdmin: boolean; checking: boolean; role: AdminRole }

function useAccess(): Access {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(false)
  const [role, setRole] = useState<AdminRole>('none')
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setReady(true) })
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setIsAdmin(false); setRole('none'); return }
    setChecking(true)
    supabase.rpc('my_team_role').then(({ data }) => {
      const r = ((data as string) || 'none') as AdminRole
      setAdminRole(r); setRole(r); setIsAdmin(r !== 'none'); setChecking(false)
    })
  }, [session?.user?.id])
  return { session, ready, isAdmin, checking, role }
}

const signOut = async () => { await supabase.auth.signOut(); location.reload() }

function GoogleButton() {
  const [err, setErr] = useState('')
  const go = async () => {
    setErr('')
    sessionStorage.setItem(ADMIN_RETURN_KEY, hubPath('/admin'))
    const opts = { redirect_uri: window.location.origin + hubPath('/') }
    // Behind the main site's proxy only the Hub mount reaches the app, so a top-level mounted
    // Hub starts OAuth on the Lovable host; that path always redirects and returns no tokens.
    const broker = oauthBrokerFor()
    const r = broker
      ? await createLovableAuth({ oauthBrokerUrl: broker }).signInWithOAuth('google', opts)
      : await lovable.auth.signInWithOAuth('google', opts)
    if (r.error) {
      sessionStorage.removeItem(ADMIN_RETURN_KEY)
      setErr(r.error.message || 'Sign-in failed')
    } else if (!('redirected' in r && r.redirected)) {
      sessionStorage.removeItem(ADMIN_RETURN_KEY)
    }
  }
  return (
    <>
      <button type="button" className="adm-google" onClick={go}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Sign in with Google
      </button>
      {err && <p className="adm-err">{err}</p>}
    </>
  )
}

function AccessCard({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <main className="adm adm-center">
      <div className="adm-access">
        <span className="adm-badge">{I.shield} Biohacking Hub</span>
        <h1>{title}</h1>
        <p>{body}</p>
        {children}
      </div>
    </main>
  )
}

function RequestAccess() {
  const [state, setState] = useState<'idle' | 'sent' | 'error'>('idle')
  useEffect(() => {
    supabase.from('admin_requests').select('status').maybeSingle().then(({ data }) => { if (data?.status === 'pending') setState('sent') })
  }, [])
  if (state === 'sent') return <p className="adm-note">Request sent — an administrator will review it.</p>
  return (
    <button type="button" className="adm-btn" onClick={async () => {
      const { error } = await supabase.rpc('request_admin_access')
      setState(error ? 'error' : 'sent')
    }}>Request admin access</button>
  )
}

import { Tooltips } from './Tooltip'
import { Img } from '../components/Img'
export default function Admin() {
  const a = useAccess()
  useEffect(() => {
    document.title = 'Site administration — Biohacking Hub'
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'
    document.head.appendChild(m)
    return () => { m.remove() }
  }, [])
  if (!a.ready || a.checking) return <AccessCard title="Checking access…" body="One moment." />
  if (!a.session) return (
    <AccessCard title="Site administration" body="This area is for the Biohacking Hub editorial team. Sign in with an administrator account to continue.">
      <GoogleButton />
    </AccessCard>
  )
  if (!a.isAdmin) return (
    <AccessCard title="No access yet" body={`${a.session.user.email ?? 'This account'} does not have administrator access. You can request it — the administrators will see your request and approve it.`}>
      <div className="adm-stack">
        <RequestAccess />
        <button type="button" className="adm-pill adm-pill--block" onClick={signOut}>Use another account</button>
      </div>
    </AccessCard>
  )
  return <DraftProvider><Dashboard session={a.session} /><Tooltips /><ConfirmHost /></DraftProvider>
}

/* ---------------- workspace ---------------- */

type View = 'panel' | 'split' | 'live'
type Tab = AdminTab

function ViewSwitcher({ view, setView, swapped, setSwapped, tab, setTab, user }: { view: View; setView: (v: View) => void; swapped: boolean; setSwapped: (v: boolean) => void; tab: Tab; setTab: (t: Tab) => void; user: Session['user'] }) {
  const items: [View, string, React.ReactNode][] = [['panel', 'Admin panel', I.panel], ['split', 'Split view', I.split], ['live', 'Live site', I.monitor]]
  const [requests] = useCount('admin_requests')
  const name = (user.user_metadata?.['full_name'] || user.user_metadata?.['name'] || user.email || '') as string
  const avatar = (user.user_metadata?.['avatar_url'] || user.user_metadata?.['picture']) as string | undefined
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const accountButtonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!accountOpen) return
    const outside = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setAccountOpen(false); accountButtonRef.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [accountOpen])
  return (
    <div className="adm-switch-row" role="region" aria-label="Admin view and account controls">
      <div className="adm-seg">
        {items.map(([k, l, ic]) => <button key={k} type="button" className={view === k ? 'is-on' : ''} onClick={() => setView(k)}>{ic}<span>{l}</span></button>)}
      </div>
      {view === 'split' && <button type="button" className="adm-pill" onClick={() => setSwapped(!swapped)}>{I.swap} Swap sides</button>}
      <a className="adm-pill adm-live-site-link" href={hubPath('/')} target="_blank" rel="noreferrer" aria-label="Live site in a new window">{I.ext}<span className="adm-live-site-full">Live site in a new window</span><span className="adm-live-site-short">Live site</span></a>
      <div className="adm-account-tools">
        <div className="adm-account-menu" ref={accountRef}>
          <button type="button" className="adm-pill adm-user-button" ref={accountButtonRef} aria-expanded={accountOpen} aria-controls="adm-account-options" onClick={() => setAccountOpen(!accountOpen)}>
            {avatar ? <Img className="adm-account-avatar" src={avatar} alt="" referrerPolicy="no-referrer" /> : <span className="adm-account-avatar" aria-hidden="true">{name[0]?.toUpperCase()}</span>}
            <span className="adm-account-email adm-account-email-full">{user.email}</span><span className="adm-account-email adm-account-email-short">{user.email?.split('@')[0] || user.email}</span>
            <span aria-hidden="true">▾</span>
          </button>
          {accountOpen && <div className="adm-account-options" id="adm-account-options">
            {canManageTeam() && <button type="button" className={tab === 'admins' ? 'is-on' : ''} onClick={() => { setTab('admins'); if (view === 'live') setView('panel'); setAccountOpen(false) }}>{I.shield} Team{requests ? <b className="adm-count">{requests}</b> : null}</button>}
            <button type="button" onClick={signOut}>{I.logout} Sign out</button>
          </div>}
        </div>
      </div>
    </div>
  )
}

function LivePane() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const f = () => setN((x) => x + 1)
    window.addEventListener('hub-admin-saved', f)
    return () => window.removeEventListener('hub-admin-saved', f)
  }, [])
  return (
    <div className="adm-live">
      <div className="adm-live-bar">
        <span>{I.monitor} Live site</span>
        <span className="adm-live-tools">
          <button type="button" className="adm-link" onClick={() => setN(n + 1)}>{I.refresh} Refresh</button>
          <a className="adm-link" href={hubPath('/')} target="_blank" rel="noreferrer">{I.ext} Open</a>
        </span>
      </div>
      <iframe key={n} src={hubPath('/')} title="Live site" />
    </div>
  )
}

function Dashboard({ session }: { session: Session }) {
  const { saveBar } = useDrafts()
  const [view, setView] = useState<View>('panel')
  const [swapped, setSwapped] = useState(false)
  const [params, setParams] = useSearchParams()
  const selectedTab = adminTabFromParams(params)
  const tab = (selectedTab === 'analytics' && !canViewCounts()) || (selectedTab === 'admins' && !canManageTeam()) ? 'home' : selectedTab
  const setTab = (next: Tab) => setParams(previous => adminTabParams(previous, next))
  const body = <PanelBody session={session} tab={tab} setTab={setTab} />
  if (view === 'live') return (
    <main className="adm adm-full"><ViewSwitcher view={view} setView={setView} swapped={swapped} setSwapped={setSwapped} tab={tab} setTab={setTab} user={session.user} />{saveBar}<LivePane /></main>
  )
  if (view === 'split') {
    const panel = <div className="adm-split-panel">{body}</div>
    return (
      <main className="adm adm-full">
        <ViewSwitcher view={view} setView={setView} swapped={swapped} setSwapped={setSwapped} tab={tab} setTab={setTab} user={session.user} />
        <div className="adm-split">{swapped ? <><LivePane />{panel}</> : <>{panel}<LivePane /></>}</div>
      </main>
    )
  }
  return (
    <main className="adm adm-page">
      <div className="adm-glow" aria-hidden />
      <div className="adm-wrap">
        <ViewSwitcher view={view} setView={setView} swapped={swapped} setSwapped={setSwapped} tab={tab} setTab={setTab} user={session.user} />
        {body}
      </div>
    </main>
  )
}

const KB_TABS: [Tab, string][] = [['topic', 'Topics'], ['entity', 'Entries'], ['howto', 'How To'], ['faq', 'FAQ']]
const TABS: [Tab, string][] = [
  ['home', 'Hub'], ['article', 'Blog'], ['episode', 'Podcast'], ['entity', 'Insights'],
  ['biohacker', 'Biohackers'],
]

function PanelBody({ session, tab, setTab }: { session: Session; tab: Tab; setTab: (t: Tab) => void }) {
  const { saveBar } = useDrafts()
  const u = session.user
  const [inbox, setInbox] = useCount('submissions')
  const def = KIND_DEFS.find((d) => d.kind === tab)
  const isInsights = KB_TABS.some(([kind]) => kind === tab)
  return (
    <div className="adm-body">
      <header className="adm-head">
        <div className="adm-me">
          <div>
            <span className="adm-kicker">Hub Admin</span>
            <h1>Biohacking Hub</h1>
          </div>
        </div>
        {saveBar}
        <div className="adm-head-tools">
          <button type="button" className={tab === 'inbox' ? 'adm-pill is-on' : 'adm-pill'} onClick={() => setTab('inbox')}>{I.inbox} Inbox{inbox ? <b className="adm-count">{inbox}</b> : null}</button>
          {canViewCounts() && <button type="button" className={tab === 'analytics' ? 'adm-pill is-on' : 'adm-pill'} onClick={() => setTab('analytics')}>{I.chart} Analytics</button>}
          <button type="button" className={tab === 'history' ? 'adm-pill is-on' : 'adm-pill'} onClick={() => setTab('history')}>{I.history} History</button>
          {adminRole() === 'viewer' && <span className="adm-role-badge" data-tip="You can look around but not change anything. Ask an admin to make you an editor.">Viewer · Read only</span>}
        </div>
      </header>
      <nav className="adm-tabs" aria-label="Sections">
        {TABS.map(([k, l]) => <button key={k} type="button" className={(k === 'entity' ? isInsights : tab === k) ? 'adm-pill is-on' : 'adm-pill'} onClick={() => setTab(k === 'entity' ? 'topic' : k)}>{l}</button>)}
      </nav>
      {tab === 'home' ? <HomepageManager /> : tab === 'history' ? <History /> : tab === 'analytics' && canViewCounts() ? <AnalyticsPanel /> : tab === 'inbox' ? <Inbox setPendingCount={setInbox} /> : tab === 'admins' && canManageTeam() ? <AdminsManager email={u.email || ''} /> : def ? <ContentManager key={def.kind} def={def} insightsTabs={isInsights ? <nav className="adm-insights-tabs" aria-label="Insights sections">{KB_TABS.map(([kind, label]) => <button key={kind} type="button" className={tab === kind ? 'adm-pill is-on' : 'adm-pill'} aria-pressed={tab === kind} onClick={() => setTab(kind)}>{label}</button>)}</nav> : undefined} /> : null}
    </div>
  )
}

function AnalyticsPanel() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('analyticsTab') === 'performance' ? 'performance' : params.get('analyticsTab') === 'scripts' ? 'scripts' : params.get('analyticsTab') === 'log' ? 'log' : 'traffic'
  return <section className="adm-analytics-panel" aria-label="Analytics">
    <nav className="adm-analytics-tabs" aria-label="Analytics sections">
      {([['traffic', 'Traffic Stats'], ['log', 'Traffic Log'], ['performance', 'Page Performance'], ['scripts', 'Tracking Scripts']] as const).map(([key, label]) => <button key={key} type="button" className={selected === key ? 'is-on' : ''} aria-pressed={selected === key} onClick={() => setParams(previous => {
        const next = new URLSearchParams(previous)
        if (key === 'traffic') next.delete('analyticsTab')
        else next.set('analyticsTab', key)
        return next
      }, { preventScrollReset: true })}>{key === 'performance' ? <><span className="adm-an-tab-label-full">Page Performance</span><span className="adm-an-tab-label-mobile">Page Perf</span></> : label}</button>)}
    </nav>
    <div hidden={selected !== 'traffic'}><Analytics /></div>
    {selected === 'log' && <TrafficLog />}
    {selected === 'performance' && <div><PagePerformance /></div>}
    <div hidden={selected !== 'scripts'}><TrackingControls /></div>
  </section>
}

function InstagramPosts() {
  const showStats = canViewCounts()
  const [limit, setLimit] = useState(INITIAL_INSTAGRAM_LIMIT)
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!showStats) return
    supabase.rpc('instagram_open_stats').then(({ data, error }) => {
      setError(!!error)
      if (!error) setCounts(Object.fromEntries((data || []).map(r => [r.post_id, Number(r.opens)])))
    })
  }, [showStats])
  const posts = instagramTop(instagram['posts'].length)
  return <section className="adm-card adm-instagram-card">
    <div className="adm-card-head"><div><h2>Instagram posts</h2><p>{posts.length} saved posts from @{instagram['account'].handle}. This list is a saved snapshot, not a live Instagram feed.</p>{showStats && <p>Openings from the Hub in the last 30 days, counted once per post per browser tab session. These are not Instagram views or unique people.</p>}</div></div>
    {error && <p className="adm-err">Opening counts could not load. Reopen this section to try again.</p>}
    <ul className="adm-list adm-instagram-list">{posts.slice(0, limit).map(post => <li className="adm-row" key={post.id}>
      {showStats && <span className="adm-instagram-count" data-tip="Post openings from the Hub, last 30 days" aria-label={counts ? `${counts[post.id] || 0} Hub openings` : 'Loading opening count'}>{I.eye}{counts ? (counts[post.id] || 0).toLocaleString('en-US') : '—'}</span>}
      <span className="adm-thumb"><Img src={post.image} alt="" loading="lazy" /></span>
      <div className="adm-row-main"><b>{post.alt || post.id}</b><span className="adm-meta"><span className="adm-publish-date">{shortDate(post.timestamp)}</span><span>{post.media_type === 'CAROUSEL_ALBUM' ? 'Carousel' : post.media_type === 'REELS' ? 'Reel' : 'Post'}</span><a className="adm-link" href={post.permalink} target="_blank" rel="noopener noreferrer">{I.ext} Open on Instagram</a></span></div>
    </li>)}</ul>
    {posts.length > limit && <button type="button" className="adm-pill adm-more" onClick={() => setLimit(current => nextInstagramLimit(current, posts.length))}>Show next {Math.min(INSTAGRAM_EXPAND_SIZE, posts.length - limit)} posts</button>}
  </section>
}

function useCount(table: 'submissions' | 'admin_requests') {
  const [n, setN] = useState(0)
  useEffect(() => {
    const q = table === 'submissions'
      ? supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('done', false)
      : supabase.from('admin_requests').select('user_id', { count: 'exact', head: true }).eq('status', 'pending')
    q.then(({ count }) => setN(count || 0))
  }, [table])
  return [n, setN] as const
}

/* ---------------- shared data hooks ---------------- */

function useRows(kind: Kind) {
  const { changes, revision } = useDrafts()
  const [rows, setRows] = useState<ContentRow[] | null>(null)
  const reload = useCallback(async () => {
    const { data } = await supabase.from('content_items').select('kind,slug,data,visible,deleted,sort,updated_at').eq('kind', kind)
    setRows((data as ContentRow[]) || [])
  }, [kind, revision])
  useEffect(() => { reload() }, [reload])
  return { rows: rows ? overlayRows(rows, changes, 'content_items', kind) : null, publishedRows: rows, reload }
}

function useFeatures() {
  const { changes, stage, revision } = useDrafts()
  const [base, setBase] = useState<HomeFeature[]>([])
  const reload = useCallback(async () => {
    const { data } = await supabase.from('home_features').select('slot,mode,item_kind,item_slug')
    setBase((data as HomeFeature[]) || [])
  }, [revision])
  useEffect(() => { reload() }, [reload])
  const features = overlayRows(base, changes, 'home_features')
  const set = async (slot: string, patch: Partial<HomeFeature>) => {
    const cur = features.find(f => f.slot === slot) || { slot, mode: 'latest', item_kind: null, item_slug: null }
    stage({ table: 'home_features', key: slot, operation: 'upsert', value: { ...cur, ...patch } },
      { table: 'home_features', key: slot, operation: 'upsert', value: base.find(f => f.slot === slot) || { slot, mode: 'latest', item_kind: null, item_slug: null } })
  }
  return { features, set, reload }
}

const SLOT_LABEL: Record<string, string> = { lead: 'Lead story', blog: 'Blog card', podcast: 'Podcast card', social: 'Social media card' }

/* ---------------- content manager ---------------- */

function shortDate(v?: string) {
  if (!v) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  const d = new Date(v)
  return isNaN(+d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function lastUpdated(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  if (isNaN(+d)) return '—'
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return `${day}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}
function RowMeta({ def, x, updated, views, time }: { def: KindDef; x: any; updated?: string | undefined; views?: number | undefined; time?: number | undefined }) {
  const pub = shortDate(def.date?.(x))
  const upd = def.kind !== 'social' && x._origin !== 'built-in' ? shortDate(updated) : ''
  const a = def.author?.(x)
  const first = (a?.name || '').trim().split(/\s+/)[0]
  const isArticle = def.kind === 'article'
  const plainDates = ['article', 'episode', 'entity', 'howto', 'topic', 'faq', 'biohacker', 'report'].includes(def.kind)
  const rest = isArticle ? '' : def.sub(x)
  const who = def.author && <span className="adm-mpill adm-mpill--who" data-who-name={a?.name || 'No writer set'} data-who-img={a?.image || ''} data-who-mail={a?.email || 'No email on file'}>{a?.image ? <Img src={a.image} alt="" loading="lazy" /> : <i className="adm-mpill-ph">{I.user}</i>}{first || 'No writer'}</span>
  return (
    <span className={'adm-meta' + (isArticle ? ' adm-meta--article' : '')}>
      {!isArticle && upd && <span className={plainDates ? "adm-update-date" : "adm-mpill"} data-tip="Last updated">{!plainDates && I.pencil}{upd}</span>}
      {isArticle && who}
      {isArticle ? <>{pub && <span className="adm-publish-date" data-tip="Published">{pub}</span>}{x._origin === 'edited' && <span className="adm-updated">Updated{upd && <i data-tip="Last updated">{upd}</i>}</span>}</> : pub && <span className={plainDates ? "adm-publish-date" : "adm-mpill"} data-tip="Published">{!plainDates && I.globe}{pub}</span>}
      {!isArticle && who}
      {!isArticle && def.kind !== 'episode' && views !== undefined && <span className="adm-mpill" data-tip="Page views, last 30 days">{I.eye}{formatViewStatistic(views)}</span>}
      {time !== undefined && <span className="adm-read-time" data-tip="Median active time on page, last 30 days">{I.clock}{formatTimeStatistic(time)}</span>}
      {rest && <span className="adm-meta-rest">{rest}</span>}
    </span>
  )
}

let adminNames: Promise<Record<string, string>> | null = null
const getNames = () => adminNames ||= Promise.resolve(supabase.rpc('list_admins')).then(({ data }) => Object.fromEntries((data || []).map((a: any) => [String(a.email).toLowerCase(), a.name || ''])))
const getAt = (o: any, path: string) => path.split('.').reduce((v, k) => v?.[k], o)
function changedParts(def: KindDef, h: any): string[] {
  if (!h.before && h.after) return ['Created']
  if (h.before && !h.after) return ['Removed']
  const a = h.before?.data || {}, b = h.after?.data || {}
  const out: string[] = []
  if (h.before?.visible !== h.after?.visible) out.push(h.after?.visible ? 'Shown on site' : 'Hidden from site')
  if (h.before?.deleted !== h.after?.deleted) out.push(h.after?.deleted ? 'Removed' : 'Restored')
  for (const f of def.fields) if (JSON.stringify(getAt(a, f.k) ?? null) !== JSON.stringify(getAt(b, f.k) ?? null)) out.push(f.label)
  return out.length ? out : changeTypes(h)
}
function RowHistory({ def, slug }: { def: KindDef; slug: string }) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  useEffect(() => {
    supabase.from('activity_log').select('*').eq('kind', def.kind).eq('slug', slug).order('created_at', { ascending: false }).limit(3).then(({ data }) => setRows(data || []))
    getNames().then(setNames).catch(() => {})
  }, [def.kind, slug])
  return (
    <div className="adm-xhist">
      <div className="adm-xhist-head"><span>Recent changes</span><button type="button" className="adm-xlink">All history {I.ext}</button></div>
      {!rows ? <p className="adm-xhist-empty">Loading…</p> : !rows.length ? <p className="adm-xhist-empty">No changes published yet.</p> : (
        <ul>{rows.map((h) => {
          const mail = h.actor_email || ''
          const who = names[mail.toLowerCase()] || mail.split('@')[0] || 'System'
          return <li key={h.id}><b>{who}</b><span className="adm-xhist-mail">{mail}</span><span className="adm-mpill" data-tip="Changed on">{I.pencil}{shortDate(h.created_at)}, {new Date(h.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><em>{changedParts(def, h).join(', ')}</em></li>
        })}</ul>
      )}
    </div>
  )
}

function firstSentences(t: string, n = 2) {
  const parts = (t || '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+/g)
  return parts ? parts.slice(0, n).join(' ').trim() : (t || '').slice(0, 220)
}
function RowDetails({ def, x }: { def: KindDef; x: any }) {
  const desc = firstSentences(x.excerpt || x.detail?.intro || x.summary || x.description || x.question || x.a || '')
  const list = (label: string, v?: string[]) => v && v.length ? <div className="adm-xrow"><span>{label}</span><div className="adm-xchips">{v.map((c) => <b key={c}>{c}</b>)}</div></div> : null
  const fact = (label: string, v: any) => v || v === 0 ? <div className="adm-xfact"><span>{label}</span><b>{v}</b></div> : null
  const blocks: any[] = x.detail?.blocks || []
  const imgs = blocks.filter((b) => b?.type === 'img').length
  return (
    <div className="adm-xpanel">
      {desc && <p className="adm-xdesc">{desc}</p>}
      {list('Hub topics', x.topics)}
      <div className="adm-xfacts">
        {def.author && fact('Writer', [x.detail?.author?.name, x.detail?.author?.role].filter(Boolean).join(', ') || 'Not set')}
        {def.kind === 'article' && fact('Body sections', blocks.length || 'Short body only')}
        {def.kind === 'article' && imgs > 0 && fact('Images in body', imgs)}
        {def.kind === 'article' && fact('Highlights', (x.detail?.highlights || []).length)}
        {def.kind === 'article' && fact('FAQ questions', (x.detail?.faq || []).length)}
        {def.kind === 'episode' && fact('Guest', x.guest)}
        {def.kind === 'episode' && fact('Length', x.duration)}
        {fact('Status', x._visible ? 'Shown on the site' : 'Hidden')}
        {fact('Web address', def.url ? def.url(x._slug) : x._slug)}
      </div>
      <RowHistory def={def} slug={x._slug} />
      {x.sourceUrl && <a className="adm-xlink" href={x.sourceUrl} target="_blank" rel="noreferrer">Original source {I.ext}</a>}
    </div>
  )
}

function ContentManager({ def, insightsTabs, embedded = false }: { def: KindDef; insightsTabs?: React.ReactNode; embedded?: boolean }) {
  const { stage } = useDrafts()
  const reorderable = def.kind === 'social' || def.kind === 'problem'
  const { rows, publishedRows, reload } = useRows(def.kind)
  const { features, set: setFeature } = useFeatures()
  const [q, setQ] = useState('')
  const [articleSort, setArticleSort] = useState<ArticleSort | 'displayOrder'>(def.kind === 'problem' ? 'displayOrder' : ['article', 'episode', 'howto', 'report'].includes(def.kind) ? 'publishDate' : def.kind === 'entity' ? 'updatedDate' : 'title')
  const [filter, setFilter] = useState<ContentFilter>(DEFAULT_CONTENT_FILTER)
  const [editing, setEditing] = useState<any | null>(null)
  const [starMenu, setStarMenu] = useState<string | null>(null)
  const [platformDrag, setPlatformDrag] = useState<{slug: string; target: string} | null>(null)
  const platformDragRef = useRef<{slug: string; target: string} | null>(null)
  const [limit, setLimit] = useState(60)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [views, setViews] = useState<Record<string, number> | null>(null)
  const [times, setTimes] = useState<Record<string, number>>({})
  const showViews = canViewCounts()
  useEffect(() => {
    if (!showViews || !hasUsageStats(def.kind)) return
    supabase.rpc('hub_content_median_usage', { _kind: def.kind }).then(({ data }) => {
      setTimes(medianUsageTimes(data || []))
      setViews(Object.fromEntries((data || []).map(r => [r.slug, Number(r.views) || 0])))
    })
  }, [def.kind, showViews])

  const items = useMemo(() => {
    if (!rows) return []
    const all = mergeRows(KINDS[def.kind].base(), upgradeRows(def.kind, rows), KINDS[def.kind].key, true, defaultContentVisibility(def.kind)).map(x =>
      def.kind === 'article' ? { ...x, detail: mergeArticleDetail(builtInDetail(x._slug), x['detail']) } : x)
    const sorted = def.date ? [...all].sort((a, b) => ((def.date?.(a) || '') < (def.date?.(b) || '') ? 1 : -1)) : all
    return reorderable ? sortSocialPlatforms(sorted, rows) : sorted
  }, [rows, def])
  const filterCounts = contentFilterCounts(items)
  const filtered = items.filter((x) => {
    if (!matchesContentFilter(x._visible, filter)) return false
    if (!q) return true
    const s = (def.title(x) + ' ' + def.sub(x)).toLowerCase()
    return s.includes(q.toLowerCase())
  })

  const rowOf = (slug: string) => rows?.find((r) => r.slug === slug)
  const publishedChange = (slug: string, includeSort = false) => {
    const saved = publishedRows?.find(r => r.slug === slug)
    const builtIn = KINDS[def.kind].base().some(x => KINDS[def.kind].key(x) === slug)
    const value: Partial<ContentRow> = saved ? { ...saved } : { kind: def.kind, slug, data: {}, visible: defaultContentVisibility(def.kind), deleted: false }
    if (includeSort && value.sort == null && (saved || builtIn)) {
      const originalItems = mergeRows(KINDS[def.kind].base(), publishedRows || [], KINDS[def.kind].key, true, defaultContentVisibility(def.kind))
      value.sort = sortSocialPlatforms(originalItems, publishedRows || []).findIndex(x => x._slug === slug)
    }
    return { table: 'content_items' as const, kind: def.kind, key: slug, operation: saved || builtIn ? 'upsert' as const : 'delete' as const,
      value }
  }
  const topicNames = new Map(KINDS.topic.base().map((t: any) => [t.slug, t.name]))
  const shown = def.kind === 'social' || articleSort === 'displayOrder' ? filtered : sortAdminArticles(filtered, articleSort, x => ({
    slug: x._slug, title: def.title(x), author: def.author?.(x)?.name,
    topic: (x['topics'] || []).map((t: string) => topicNames.get(t) || t).join(', '), publishDate: def.date?.(x),
    guest: x['guest'], category: def.sub(x),
    views: views?.[x._slug] || 0,
    updatedDate: rowOf(x._slug)?.updated_at || (def.kind === 'entity' ? def.date?.(x) : ''),
  }))
  const write = async (slug: string, patch: Partial<ContentRow>, action: string) => {
    const before = rowOf(slug) || null
    const base = before || { kind: def.kind, slug, data: {}, visible: defaultContentVisibility(def.kind), deleted: false }
    const published = publishedChange(slug, 'sort' in base || 'sort' in patch)
    if (def.kind === 'biohacker' && action === 'edit' && patch.data && published.operation === 'upsert') {
      const original = KINDS.biohacker.base().find(x => KINDS.biohacker.key(x) === slug)
      published.value = { ...published.value, data: { ...original, ...published.value.data } }
    }
    stage({ table: 'content_items', kind: def.kind, key: slug, operation: 'upsert', value: { ...base, ...patch, kind: def.kind, slug } }, published)
    return true
  }
  const toggleVisible = (x: any) => write(x._slug, { visible: !x._visible, data: rowOf(x._slug)?.data || {} }, x._visible ? 'hide' : 'show')
  const movePlatform = (slug: string, direction: -1 | 1) => {
    const next = moveSocialPlatform(items, slug, direction)
    savePlatformOrder(next)
  }
  const savePlatformOrder = (next: typeof items) => {
    if (next === items) return
    next.forEach((item, sort) => {
      if (rowOf(item._slug)?.sort !== sort) write(item._slug, { sort }, 'reorder')
    })
  }
  const remove = async (x: any) => {
    if (!(await askDelete(def.title(x), 'It will disappear from the site once you save your changes. You can undo this from History.'))) return
    if (x._origin === 'new') {
      stage({ table: 'content_items', kind: def.kind, key: x._slug, operation: 'delete' }, publishedChange(x._slug))
    } else await write(x._slug, { deleted: true, data: rowOf(x._slug)?.data || {} }, 'delete')
  }
  const restore = async (slug: string) => {
    if (!confirm('Discard all edits and return to the original version?')) return
    stage({ table: 'content_items', kind: def.kind, key: slug, operation: 'delete' }, publishedChange(slug)); closeEditor()
  }

  const starredSlots = (slug: string) => (def.star || []).filter((s) => { const f = features.find((x) => x.slot === s); return f?.mode === 'pinned' && f.item_slug === slug })
  const star = async (slug: string, slot: string) => {
    const on = starredSlots(slug).includes(slot as any)
    await setFeature(slot, on ? { mode: 'latest', item_kind: null, item_slug: null } : { mode: 'pinned', item_kind: def.kind, item_slug: slug })
    setStarMenu(null)
  }

  // The browser's Back button closes the editor like Cancel: opening it adds one history
  // step, and every way of closing goes back over that step.
  const isEditing = !!editing
  useEffect(() => {
    if (!isEditing) return
    if (!window.history.state?.admEdit) window.history.pushState({ ...(window.history.state || {}), admEdit: true }, '')
    const onPop = () => setEditing(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [isEditing])
  const closeEditor = () => { if (window.history.state?.admEdit) window.history.back(); else setEditing(null) }

  const open = (x?: any) => {
    if (!x) return setEditing({ _new: true })
    let item = { ...x }
    if (def.kind === 'article') item.detail = mergeArticleDetail(builtInDetail(x._slug), x.detail)
    setEditing(item)
  }

  return (
    <section className={embedded ? 'adm-content-embedded' : 'adm-card'}>
      <div className="adm-card-head">
        {!embedded && <div>
          <h2>{insightsTabs ? 'Insights' : def.label}</h2>
          {def.star && <p>Star an item to feature it in the Hub hero</p>}
          {def.kind === 'report' && <p>Reports start hidden. Use the visibility control, then Publish changes to show a report publicly.</p>}
          {def.kind === 'social' && <p>Drag the handles to set display order, then Publish changes.</p>}
        </div>}
        <button type="button" className="adm-btn" onClick={() => open()}>{I.plus} Add {def.singular}</button>
      </div>
      {def.kind === 'episode' && rows ? <EpisodeTagReview rows={rows} write={write} /> : null}
      {insightsTabs}
      <div className="adm-toolbar">
        <AdminSearch value={q} onChange={setQ} />
        {def.kind !== 'social' && <select className="adm-field adm-article-sort" aria-label={def.kind === 'article' ? 'Sort articles' : `Sort ${def.label}`} value={articleSort} onChange={e => { setArticleSort(e.target.value as ArticleSort | 'displayOrder'); setLimit(60) }}>
          {def.kind === 'problem' && <option value="displayOrder">Display order</option>}
          {adminSortOptions(def.kind, showViews).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>}
        <div className="adm-seg adm-seg--sm">
          {(['active', 'hidden', 'all'] as const).map((f) => <button key={f} type="button" className={filter === f ? 'is-on' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : f === 'active' ? 'Active' : 'Hidden'}<span className="adm-filter-count">{rows ? filterCounts[f] : '—'}</span></button>)}
        </div>
      </div>
      {!rows ? <p className="adm-hint">Loading…</p> : (
        <ul className="adm-list adm-content-list">
          {shown.slice(0, limit).map((x) => {
            const stars = starredSlots(x._slug)
            const img = def.image?.(x)
            return (
              <li key={x._slug} data-platform-slug={reorderable ? x._slug : undefined} className={'adm-row' + (platformDrag?.slug === x._slug ? ' is-dragging' : '') + (platformDrag?.target === x._slug && platformDrag.slug !== x._slug ? ' is-drag-target' : '') + (def.kind === 'article' ? ' adm-row--article' : def.kind === 'episode' ? ' adm-row--episode' : '') + (showViews ? '' : ' adm-row--no-views') + (showViews && hasUsageStats(def.kind) ? ' adm-row--stats' : '') + (x._visible ? '' : ' is-hidden')}>
                {showViews && hasUsageStats(def.kind) && <span className="adm-article-views"><span data-tip="Page views, last 30 days" aria-label={views?.[x._slug] ? `${views[x._slug]?.toLocaleString('en-US')} views, last 30 days` : 'No page views yet, last 30 days'}>{I.eye}<span className="adm-view-count">{formatViewStatistic(views?.[x._slug])}</span></span><span className="adm-read-time" data-tip="Median active time on page, last 30 days" aria-label={times[x._slug] ? `Median active time ${formatTimeStatistic(times[x._slug])}, last 30 days` : 'No median active time yet, last 30 days'}>{I.clock}{formatTimeStatistic(times[x._slug])}</span></span>}
                {def.image && <span className="adm-thumb">{img ? <Img src={img} maxW={240} alt="" loading="lazy" /> : I.image}</span>}
                <div className="adm-row-main adm-row-main--expand">
                  <button type="button" className="adm-row-expand" onClick={() => setExpanded(expanded === x._slug ? null : x._slug)} aria-expanded={expanded === x._slug} aria-label={`Show more details for ${def.title(x) || 'Untitled'}`} />
                  {def.kind === 'article' ? <span className="adm-article-heading"><button type="button" className="adm-row-title" onClick={() => open(x)}><b>{def.title(x) || <em>Untitled</em>}</b></button><span className="adm-mpill adm-article-topic" data-tip="Hub topic">{def.sub(x) || 'No topic'}</span></span> : <button type="button" className="adm-row-title" onClick={() => open(x)}><b>{def.title(x) || <em>Untitled</em>}</b></button>}
                  <RowMeta def={def} x={x} updated={rowOf(x._slug)?.updated_at} />
                <span className="adm-row-tags adm-row-tags--in">
                  {!x._visible && <span className="adm-tag adm-tag--muted">Hidden</span>}
                  {stars.map((s) => <span key={s} className="adm-tag adm-tag--star">{SLOT_LABEL[s]}</span>)}
                </span>
                </div>
                <span className="adm-row-tags adm-row-tags--out">
                  {!x._visible && <span className="adm-tag adm-tag--muted">Hidden</span>}
                  {stars.map((s) => <span key={s} className="adm-tag adm-tag--star">{SLOT_LABEL[s]}</span>)}
                </span>
                <span className="adm-row-tools">
                  {reorderable && <>
                    <button type="button" className="adm-icon-btn adm-drag-handle" aria-label={`Reorder ${def.title(x)}`} data-tip="Drag to reorder; keyboard: up/down arrows"
                      onPointerDown={e => {
                        if (e.button !== 0) return
                        if (def.kind === 'problem') setArticleSort('displayOrder')
                        e.preventDefault()
                        e.currentTarget.focus()
                        e.currentTarget.setPointerCapture(e.pointerId)
                        platformDragRef.current = { slug: x._slug, target: x._slug }
                        setPlatformDrag(platformDragRef.current)
                      }}
                      onPointerMove={e => {
                        const drag = platformDragRef.current
                        if (!drag) return
                        const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-platform-slug]')
                        const slug = target?.getAttribute('data-platform-slug')
                        if (slug && target?.closest('.adm-content-list') === e.currentTarget.closest('.adm-content-list')) {
                          platformDragRef.current = { ...drag, target: slug }
                          setPlatformDrag(platformDragRef.current)
                        }
                        if (e.clientY < 70) window.scrollBy(0, -16)
                        else if (e.clientY > window.innerHeight - 70) window.scrollBy(0, 16)
                      }}
                      onPointerUp={e => {
                        const drag = platformDragRef.current
                        platformDragRef.current = null
                        setPlatformDrag(null)
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
                        if (drag) savePlatformOrder(dragSocialPlatform(items, drag.slug, drag.target))
                      }}
                      onPointerCancel={() => { platformDragRef.current = null; setPlatformDrag(null) }}
                      onLostPointerCapture={() => { platformDragRef.current = null; setPlatformDrag(null) }}
                      onKeyDown={e => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault()
                          if (def.kind === 'problem') setArticleSort('displayOrder')
                          movePlatform(x._slug, e.key === 'ArrowUp' ? -1 : 1)
                        }
                      }}>
                      <svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor" aria-hidden="true">{[5, 10, 15].flatMap(cy => [6, 12].map(cx => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" />))}</svg>
                    </button>
                  </>}
                  <button type="button" className="adm-icon-btn" onClick={() => open(x)} aria-label="Edit" data-tip="Edit this item">{I.pencil}</button>
                  <button type="button" className="adm-icon-btn" onClick={() => toggleVisible(x)} data-tip={x._visible ? 'Shown on the site. Click to hide it' : 'Hidden from the site. Click to show it'} aria-label="Toggle visibility">{x._visible ? I.eye : I.eyeOff}</button>
                  <button type="button" className="adm-icon-btn adm-danger" onClick={() => remove(x)} aria-label="Delete" data-tip="Delete this item">{I.trash}</button>
                  {def.star && (
                    <span className="adm-star-wrap">
                      <button type="button" className={'adm-icon-btn adm-star' + (stars.length ? ' is-on' : '')} data-tip={stars.length ? 'Featured on the Hub. Click to change' : 'Feature on the Hub'}
                        aria-label="Feature on the Hub" onClick={() => def.star?.length === 1 ? star(x._slug, def.star[0]!) : setStarMenu(starMenu === x._slug ? null : x._slug)}>
                        {stars.length ? I.starFill : I.star}
                      </button>
                      {starMenu === x._slug && (
                        <span className="adm-menu">
                          {def.star.map((s) => <button key={s} type="button" onClick={() => star(x._slug, s)}>{starredSlots(x._slug).includes(s) ? I.starFill : I.star} {starredSlots(x._slug).includes(s) ? `Remove from ${SLOT_LABEL[s]}` : `Feature as ${SLOT_LABEL[s]}`}</button>)}
                        </span>
                      )}
                    </span>
                  )}
                  {def.url && x._visible && <a className="adm-icon-btn" href={hubPath(def.url(x._slug))} target="_blank" rel="noreferrer" data-tip="Open this page on the site" aria-label="View on site">{I.ext}</a>}
                  <button type="button" className={'adm-icon-btn adm-xbtn' + (expanded === x._slug ? ' is-open' : '')} onClick={() => setExpanded(expanded === x._slug ? null : x._slug)} aria-expanded={expanded === x._slug} aria-label="More details" data-tip={expanded === x._slug ? 'Hide details' : 'Show more details'}>{I.down}</button>
                </span>
                {expanded === x._slug && <RowDetails def={def} x={x} />}
              </li>
            )
          })}
        </ul>
      )}
      {shown.length > limit && <button type="button" className="adm-pill adm-more" onClick={() => setLimit(limit + 60)}>Show more ({shown.length - limit} left)</button>}
      {rows && !shown.length && <p className="adm-hint">Nothing matches.</p>}
      {editing && (
        <Editor def={def} item={editing} existing={new Set(items.map((x) => x._slug))} updatedAt={editing._new ? undefined : rowOf(editing._slug)?.updated_at}
          onClose={closeEditor}
          onRestore={editing._origin === 'edited' ? () => restore(editing._slug) : undefined}
          onSave={async (slug, data) => {
            const row = rowOf(slug)
            const ok = await write(slug, { data, visible: row?.visible ?? defaultContentVisibility(def.kind), deleted: false }, editing._new ? 'create' : 'edit')
            if (ok) closeEditor()
          }} />
      )}
    </section>
  )
}

function Editor({ def, item, existing, updatedAt, onClose, onSave, onRestore }: { def: KindDef; item: any; existing: Set<string>; updatedAt?: string | undefined; onClose: () => void; onSave: (slug: string, data: any) => Promise<void>; onRestore?: (() => void) | undefined }) {
  const { _slug, _origin, _visible, _deleted, _new, ...initial } = item
  const [v, setV] = useState<any>(() => def.kind === 'article' && !initial.sources && initial.sourceUrl ? { ...initial, sources: [initial.sourceUrl] } : initial)
  const [slug, setSlug] = useState<string>(_slug || '')
  const [slugTouched, setSlugTouched] = useState(false)
  const [example, setExample] = useState<string | null>(null)
  const closeExample = useCallback(() => setExample(null), [])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const titleKey = (def.fields.find((f) => f.required && f.type === 'text') ?? def.fields.find((f) => f.type === 'text') ?? def.fields[0])?.k
  const autoSlug = _new && !slugTouched ? keyOf((titleKey ? getPath(v, titleKey) : '') || '') : slug

  const save = async () => {
    const missing = def.fields.filter((f) => f.required && !getPath(v, f.k))
    if (missing.length) return setErr(`Please fill in: ${missing.map((f) => f.label).join(', ')}`)
    const finalSlug = _new ? autoSlug : _slug
    if (!finalSlug) return setErr('Please add a web address (slug).')
    if (_new && existing.has(finalSlug)) return setErr('Another item already uses this web address — change the slug.')
    let data = { ...v }
    for (const f of def.fields) if (f.type === 'lines' || f.type === 'list') { const x = getPath(data, f.k); if (Array.isArray(x)) data = setPath(data, f.k, x.map((s: string) => s.trim()).filter(Boolean)) }
    if (def.kind === 'article') data = prepareArticle(data, finalSlug)
    if (_new) data.slug = finalSlug
    setBusy(true); setErr('')
    await onSave(finalSlug, data)
    setBusy(false)
  }

  return (
    <Modal wide fullScreen={def.kind === 'article'} className={def.kind === 'entity' ? 'adm-modal--entry' : ''} title={_new ? `New ${def.singular}` : `Edit ${def.singular}`} onClose={onClose}
      footer={<>
        {err && <p className="adm-err adm-grow">{err}</p>}
        {!err && <span className="adm-grow adm-hint">{_new ? 'New items stay unpublished until Publish changes.' : `Last updated: ${lastUpdated(updatedAt)}`}</span>}
        {onRestore && <button type="button" className="adm-pill" onClick={onRestore}>{I.restore} Restore original</button>}
        <button type="button" className="adm-pill" onClick={onClose}>Cancel</button>
        {def.kind === 'article' && <button type="button" className="adm-pill" disabled={busy} onClick={() => {
          const previewSlug = (_new ? autoSlug : _slug) || 'untitled'
          setErr(openArticlePreview(prepareArticle(v, previewSlug), previewSlug) || '')
        }}>{I.eye} Preview {I.ext}</button>}
        <button type="button" className="adm-btn" onClick={save} disabled={busy}>{busy ? 'Applying…' : _new ? 'Create' : 'Apply edits'}</button>
      </>}>
      <div className="adm-form">
        {_new && (
          <label className="adm-wide">
            <span className="adm-label">Web address</span>
            <div className="adm-slug"><span>{def.url ? def.url('').replace(/\/$/, '') + '/' : ''}</span>
              <input className="adm-field" value={autoSlug} onChange={(e) => { setSlugTouched(true); setSlug(keyOf(e.target.value)) }} placeholder="filled from the title" /></div>
          </label>
        )}
        {(() => {
          const richBody = def.kind === 'article' || def.kind === 'entity'
          const cell = (f: any) => (
            <div key={f.k} data-field={f.k} className={f.cls ? f.cls : f.wide || ['blocks', 'records', 'chips', 'image'].includes(f.type) ? 'adm-wide' : ''}>
              <span className="adm-label">{f.label}{f.required ? ' *' : ''}</span>
              {f.scan
                ? <MentionAssist f={f} article={v} value={getPath(v, f.k) || []} onChange={(x) => setV((cur: any) => setPath(cur, f.k, x))} />
                : <FieldInput f={f} value={getPath(v, f.k)} onChange={(x) => setV((cur: any) => setPath(cur, f.k, x))} folder={def.kind} rich={richBody} />}
              {f.help && <small className="adm-help">{f.help}</small>}
            </div>
          )
          const groups: { g?: { title: string; sub: string; ex?: string }; fs: any[] }[] = []
          def.fields.forEach((f: any) => { if (f.group || !groups.length) groups.push({ g: f.group, fs: [] }); groups[groups.length - 1]?.fs.push(f) })
          return groups.map((gr, i) => gr.g ? (
            <section key={i} className="adm-sec adm-wide" data-section={gr.fs[0]?.k}>
              <div className="adm-sec-head"><div>
                <h3 className="adm-sec-title">{gr.g.title}</h3>
                <p className="adm-sec-sub">{richBody && gr.fs.some((f) => f.type === 'blocks') ? `Write and format the whole ${def.singular} on one page — headings, lists, links, images and more.` : gr.g.sub}</p>
              </div>{EX_PAGE[def.kind] && (gr.g.ex || (def.kind === 'article' && EX_KEY[gr.g.title])) && (
                <button type="button" className="adm-icon-btn" data-tip={`See where this shows on a real ${def.singular}`} aria-label="See an example" onClick={() => setExample(gr.g?.ex || EX_KEY[gr.g?.title || ''] || null)}>{I.expand}</button>
              )}</div>
              <div className="adm-form">{def.kind === 'episode' && gr.g?.ex === 'ep-tags' ? <EpisodeTagAssist fields={gr.fs} episode={v} isNew={!!_new} onChange={(key, x) => setV((cur: any) => setPath(cur, key, x))} /> : gr.fs.map(cell)}</div>
            </section>
          ) : gr.fs.map(cell))
        })()}
      </div>
      {example && <ExampleDialog key={example} src={hubPath(`${EX_PAGE[def.kind]}?example=${example}`)} example={example} title={`Example ${def.singular}`} onClose={closeExample} />}
    </Modal>
  )
}

const profileExample = H['kris-gethin'] || Object.values(H).find((profile) => profile['speaker'] && profile['image'] && profile['bio']?.length && profile['highlights']?.length && (profile['topics']?.length || profile['focus']?.length) && (profile['website'] || profile['organizations']?.length)) || Object.values(H).find((profile) => profile['image'] && profile['bio']?.length && profile['highlights']?.length) || Object.values(H)[0]
const EX_PAGE: Record<string, string> = { article: '/articles/15-longevity-biomarkers-everyone-should-track', episode: '/podcast/why-normal-tests-don-t-mean-you-re-healthy', entity: '/knowledge/hrv', biohacker: profileExample ? `/biohackers/${profileExample['slug']}` : '' }
const EX_KEY: Record<string, string> = { 'Basics': 'basics', 'Cover and summary': 'cover', 'Article body': 'body', 'Tags': 'tags', 'Author': 'writer', 'Highlights': 'highlights', 'Sources': 'writer', 'FAQ': 'highlights' }

/* ---------------- homepage ---------------- */

function HomepageManager() {
  const showViews = canViewCounts()
  const { changes, stage, revision } = useDrafts()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const chooser = featureChooserFromParams(searchParams)
  const setChooser = (value: string | null) => {
    if (!value && (location.state as { admFeatureChooser?: boolean } | null)?.admFeatureChooser) navigate(-1)
    else setSearchParams(featureChooserParams(searchParams, value), {
      replace: !value,
      state: { ...(location.state as object | null), admFeatureChooser: !!value },
    })
  }
  const [chooseKind, setChooseKind] = useState<'article' | 'episode'>('article')
  const [chooseQuery, setChooseQuery] = useState('')
  const { rows: pRows } = useRows('problem')
  const problemList = useMemo(() => sortSocialPlatforms(mergeRows(KINDS.problem.base(), pRows || [], KINDS.problem.key), pRows || []), [pRows])
  const { features, set } = useFeatures()
  const { rows: aRows } = useRows('article')
  const { rows: eRows } = useRows('episode')
  const [pop, setPop] = useState<Record<string, { slug: string; views: number }[]>>({})
  const [popAll, setPopAll] = useState(false)
  const [socialPopularity, setSocialPopularity] = useState<string[]>([])
  const [socialCounts, setSocialCounts] = useState<Record<string, number> | null>(null)
  const [socialPopularityError, setSocialPopularityError] = useState(false)
  const activePopularity = popularSections(features)
  const [startBase, setStartBase] = useState<Partial<StartHere> | undefined>()
  const [socialBase, setSocialBase] = useState<SocialHeroSelection | undefined>()
  const [layoutBase, setLayoutBase] = useState<HeroLayout>()
  const [layoutError, setLayoutError] = useState(false)
  const layoutRow = changes.find(c => c.table === 'site_settings' && c.key === 'hero_layout')
  const layout = heroLayoutValue(layoutRow ? layoutRow.value : layoutBase)
  const setLayout = (headingOnly: boolean) => stage({ table: 'site_settings', key: 'hero_layout', operation: 'upsert', value: { headingOnly } },
    { table: 'site_settings', key: 'hero_layout', operation: 'upsert', value: heroLayoutValue(layoutBase) })
  const socialRow = changes.find(c => c.table === 'site_settings' && c.key === 'social_hero')
  const socialSelection: SocialHeroSelection = (socialRow ? socialRow.operation === 'delete' ? undefined : socialRow.value : socialBase) || { mode: 'latest' }
  const socialActive = socialSelection.mode === 'popular'
  const popularSelected = activePopularity.article || activePopularity.episode || socialActive
  const socialPost = resolveSocialHero(instagram['posts'], socialSelection, socialPopularity)
  const popularPosts = socialPopularity.map(id => instagram['posts'].find((post: any) => post.id === id)).filter(Boolean)
  const setSocial = (value: SocialHeroSelection) => stage({ table: 'site_settings', key: 'social_hero', operation: 'upsert', value },
    { table: 'site_settings', key: 'social_hero', operation: 'upsert', value: socialBase || { mode: 'latest' } })
  const startRow = changes.find(c => c.table === 'site_settings' && c.key === 'start_here')
  const start = startHereValue(startRow ? startRow.operation === 'delete' ? undefined : startRow.value : startBase, problemList.map(p => p._slug))
  const setStart = (value: StartHere) => stage({ table: 'site_settings', key: 'start_here', operation: 'upsert', value },
    { table: 'site_settings', key: 'start_here', operation: 'upsert', value: startHereValue(startBase, problemList.map(p => p._slug)) })
  useEffect(() => {
    Promise.all([supabase.rpc('popular_items', { _kind: 'article', _limit: 10 }), supabase.rpc('popular_items', { _kind: 'episode', _limit: 10 })])
      .then(([a, e]) => setPop({ article: (a.data as any) || [], episode: (e.data as any) || [] }))
    supabase.rpc('popular_instagram_posts').then(({ data, error }) => {
      setSocialPopularityError(!!error)
      if (data) setSocialPopularity(data.map(post => post.post_id))
    })
    if (showViews) supabase.rpc('instagram_open_stats').then(({ data, error }) => {
      setSocialCounts(error || !data ? null : Object.fromEntries(data.map(post => [post.post_id, Number(post.opens)])))
    })
    supabase.from('site_settings').select('value').eq('key', 'start_here').maybeSingle().then(({ data }) => setStartBase(data?.value as any))
    supabase.from('site_settings').select('value').eq('key', 'social_hero').maybeSingle().then(({ data }) => setSocialBase(data?.value as SocialHeroSelection | undefined))
    supabase.from('site_settings').select('value').eq('key', 'hero_layout').maybeSingle().then(({ data, error }) => {
      setLayoutError(!!error)
      if (!error) setLayoutBase(heroLayoutValue(data?.value as Partial<HeroLayout> | undefined))
    })
  }, [revision, showViews])
  const lists = useMemo(() => ({
    article: aRows ? mergeRows(KINDS.article.base(), aRows, KINDS.article.key).sort((a: any, b: any) => (a.date < b.date ? 1 : -1)) : [],
    episode: eRows ? mergeRows(KINDS.episode.base(), eRows, KINDS.episode.key).sort((a: any, b: any) => (a.date < b.date ? 1 : -1)) : [],
  }), [aRows, eRows])

  const resolved = useMemo(() => resolveHero(features, lists, Object.fromEntries(Object.entries(pop).map(([k, v]) => [k, v.map(x => x.slug)]))), [features, lists, pop])

  if (chooser === 'social') return <section className="adm-card">
    <div className="adm-card-head"><div><h2>Choose content · Social media card</h2></div><button type="button" className="adm-pill" onClick={() => setChooser(null)}>Back to Hub</button></div>
    <div className="adm-toolbar"><AdminSearch value={chooseQuery} onChange={setChooseQuery} /></div>
    <ul className="adm-list">{instagramTop(instagram['posts'].length).filter(post => [post.alt, post.timestamp].join(' ').toLowerCase().includes(chooseQuery.toLowerCase())).map(post => <li className="adm-row" key={post.id}>
      <span className="adm-thumb"><Img src={post.image} maxW={240} alt="" loading="lazy" /></span><div className="adm-row-main adm-row-static"><b>{post.alt || `Post from @${instagram['account'].handle}`}</b><span>Instagram · {post.timestamp.slice(0, 10)}</span></div>
      <button type="button" className="adm-pill" onClick={() => { setSocial({ mode: 'pinned', postId: post.id }); setChooser(null) }}>Select</button>
    </li>)}</ul>
  </section>

  if (chooser) return <section className="adm-card">
    <div className="adm-card-head"><div><h2>Choose content · {SLOT_LABEL[chooser]}</h2></div><button type="button" className="adm-pill" onClick={() => setChooser(null)}>Back to Hub</button></div>
    <div className="adm-toolbar"><div className="adm-seg adm-seg--sm" role="group" aria-label="Content type">
      {([['article', 'Blog article'], ['episode', 'Podcast episode']] as const).map(([kk, ll]) => <button key={kk} type="button" className={chooseKind === kk ? 'is-on' : ''} onClick={() => setChooseKind(kk)}>{ll}</button>)}
    </div>
    <AdminSearch value={chooseQuery} onChange={setChooseQuery} /></div>
    <ul className="adm-list">{lists[chooseKind].filter(x => [x['title'], x['guest'], x['date']].join(' ').toLowerCase().includes(chooseQuery.toLowerCase())).map(x => <li className="adm-row" key={x._slug}>
      <span className="adm-thumb">{x['image'] ? <Img src={x['image']} maxW={240} alt="" loading="lazy" /> : I.image}</span><div className="adm-row-main adm-row-static"><b>{x['title']}</b><span>{x['date']}{x['guest'] ? ` · ${x['guest']}` : ''}</span></div>
      <button type="button" className="adm-pill" onClick={() => { set(chooser, { mode: 'pinned', item_kind: chooseKind, item_slug: x._slug }); setChooser(null) }}>Select</button>
    </li>)}</ul>
  </section>

  return (
    <>
      <section className="adm-card">
        <div className="adm-card-head adm-hero-head"><h2>Hub hero</h2><p>Choose what each hero card shows. Starring an item in Blog or Podcast pins it here too.</p></div>
        <div className="adm-toolbar">
          {layoutBase || layoutRow ? <label className="adm-switch adm-switch--heading-only"><input type="checkbox" role="switch" checked={!layout.headingOnly} disabled={!layoutBase || layoutError} onChange={e => setLayout(!e.target.checked)} /><span aria-hidden="true" />Hero background: {layout.headingOnly ? 'Light' : 'Dark'}</label>
            : <span className="adm-switch" role="status">Hero background: {layoutError ? 'Unavailable' : 'Loading…'}</span>}
          <small className="adm-help">{layoutError ? 'Background setting could not be loaded. Reopen Hub to retry.' : 'Light keeps the dark background in the heading; Dark extends it behind the hero cards.'}</small>
        </div>
        <div className="adm-slots">
          {(['lead', 'blog', 'podcast'] as const).map((slot) => {
            const f = features.find((x) => x.slot === slot)
            const k: 'article' | 'episode' = f?.mode === 'pinned' && f.item_kind === 'episode' ? 'episode' : slot === 'podcast' ? 'episode' : 'article'
            const it = resolved[slot]
            const mode = f?.mode || 'latest'
            return (
              <div className="adm-slot" key={slot}>
                <span className="adm-kicker">{SLOT_LABEL[slot]}</span>
                <div className="adm-slot-art">{it?.image ? <Img src={it.image} maxW={800} alt="" /> : I.image}</div>
                <b className="adm-slot-title">{it?.title || '—'}</b>
                <span className="adm-hint adm-slot-date">{it?.date || ''}</span>
                <div className="adm-seg adm-seg--sm adm-seg--fill">
                  {(['latest', 'popular', 'pinned'] as const).map((m) => (
                    <button key={m} type="button" className={mode === m ? 'is-on' : ''} onClick={() => { if (m === 'pinned') { setChooseKind(k); setChooser(slot); setChooseQuery('') } else set(slot, { mode: m, item_kind: null, item_slug: null }) }}>
                      {m === 'latest' ? 'Latest' : m === 'popular' ? 'Popular' : 'Featured'}
                    </button>
                  ))}
                </div>
                <small className="adm-help adm-slot-help">{mode === 'popular' ? (showViews ? ((pop[k] || []).length ? `Most viewed in the last 30 days (${pop[k]?.[0]?.views} views for the top one).` : 'No views counted yet — showing the latest until visitors start reading.') : 'Automatically selected by popularity.') : mode === 'latest' ? `Newest ${k === 'article' ? 'blog post' : 'episode'} not already shown.` : ''}</small>
              </div>
            )
          })}
          <div className="adm-slot adm-slot--social">
            <span className="adm-kicker">Social media card</span>
            <div className="adm-slot-art">{socialPost?.image ? <Img src={socialPost.image} maxW={800} alt="" /> : I.image}</div>
            <b className="adm-slot-title">{socialPost?.alt || '—'}</b>
            <span className="adm-hint adm-slot-date">{socialPost?.timestamp.slice(0, 10) || ''}</span>
            <div className="adm-seg adm-seg--sm adm-seg--fill" role="group" aria-label="Social media card selection">
              <button type="button" className={socialSelection.mode === 'latest' ? 'is-on' : ''} onClick={() => setSocial({ mode: 'latest' })}>Latest</button>
              <button type="button" className={socialActive ? 'is-on' : ''} onClick={() => setSocial({ mode: 'popular' })}>Popular</button>
              <button type="button" className={socialSelection.mode === 'pinned' ? 'is-on' : ''} onClick={() => { setChooser('social'); setChooseQuery('') }}>Featured</button>
            </div>
            <small className="adm-help adm-slot-help">{socialActive ? (socialPopularityError ? 'Popularity could not be refreshed. Try reopening Hub.' : popularPosts.length ? 'Most opened Instagram post from the Hub in the last 30 days.' : 'No Hub openings yet — showing the latest imported post.') : socialSelection.mode === 'latest' ? 'Newest imported Instagram post.' : 'Selected Instagram post.'}</small>
          </div>
        </div>
      {showViews && popularSelected && <fieldset className="adm-hero-popularity" aria-label="Popular">
        <div className="adm-card-head"><div><h2>Popular</h2><p>Last 30 days · Lists follow each card’s Popular setting · Instagram counts Hub openings.</p></div></div>
        <div className="adm-pop">
          {(['article', 'episode'] as const).filter(k => activePopularity[k]).map((k) => (
            <fieldset className="adm-pop-section" key={k} aria-label={k === 'article' ? 'Blog posts' : 'Podcast episodes'}>
              <span className="adm-kicker">{k === 'article' ? 'Blog posts' : 'Podcast episodes'}</span>
              {(pop[k] || []).length ? <ol className="adm-pop-list">{pop[k]?.slice(0, popAll ? 10 : 5).map((p, i) => {
                const x: any = lists[k].find((y: any) => y._slug === p.slug)
                return <li key={p.slug}><span className="adm-pop-n">{i + 1}</span><span className="adm-thumb">{x?.image ? <Img src={x.image} maxW={240} alt="" loading="lazy" /> : I.image}</span>
                  <span className="adm-pop-title" data-tip={x?.title || p.slug}>{x?.title || p.slug}</span>
                  <span className="adm-mpill" data-tip="Page views, last 30 days">{I.eye}{Number(p.views).toLocaleString('en-US')}</span></li>
              })}</ol> : <p className="adm-hint">No views yet.</p>}
              {(pop[k] || []).length > 5 && <button type="button" className="adm-pill adm-more" onClick={() => setPopAll(!popAll)}>{popAll ? 'Show top 5' : 'Show top 10'}</button>}
            </fieldset>
          ))}
          {socialActive && <fieldset className="adm-pop-section" aria-label="Popular Instagram posts">
            <span className="adm-kicker">Instagram posts</span>
            {popularPosts.length ? <ol className="adm-pop-list">{popularPosts.slice(0, popAll ? 10 : 5).map((post, i) => <li key={post.id}>
              <span className="adm-pop-n">{i + 1}</span>
              <span className="adm-thumb"><Img src={post.image} maxW={240} alt="" loading="lazy" /></span>
              <span className="adm-pop-title" data-tip={post.alt}>{post.alt || `Post from @${instagram['account'].handle}`}</span>
              <span className="adm-mpill" data-tip="Post openings from the Hub, last 30 days">{I.eye}{socialCounts?.[post.id] == null ? '—' : socialCounts[post.id]?.toLocaleString('en-US')}</span>
            </li>)}</ol> : <p className="adm-hint">{socialPopularityError ? 'Could not load popular posts. Try reopening Hub.' : 'No Hub openings yet.'}</p>}
            {popularPosts.length > 5 && <button type="button" className="adm-pill adm-more" onClick={() => setPopAll(!popAll)}>{popAll ? 'Show top 5' : 'Show top 10'}</button>}
          </fieldset>}
        </div>
      </fieldset>}
      </section>
      <section className="adm-card">
        <div className="adm-card-head"><div><h2>What are you interested in?</h2><p>Set the Hub card’s heading and text. Drag the handles to order interests, then Publish changes.</p></div></div>
        <div className="adm-form">
          <label className="adm-wide"><span className="adm-label">Heading</span><input className="adm-field" value={start.title || ''} placeholder="What are you interested in?" onChange={(e) => setStart({ ...start, title: e.target.value })} /></label>
          <label className="adm-wide"><span className="adm-label">Text</span><textarea className="adm-field" rows={2} value={start.body || ''} placeholder="Optional short line under the heading" onChange={(e) => setStart({ ...start, body: e.target.value })} /></label>
        </div>
        <ContentManager def={KIND_DEFS.find(d => d.kind === 'problem')!} embedded />
      </section>

      <InstagramPosts />
      <ContentManager def={KIND_DEFS.find(d => d.kind === 'social')!} />
    </>
  )
}

/* ---------------- inbox ---------------- */

function Inbox({ setPendingCount }: { setPendingCount: React.Dispatch<React.SetStateAction<number>> }) {
  const [kind, setKind] = useState<'biohacker' | 'newsletter'>(DEFAULT_INBOX_KIND)
  const [rows, setRows] = useState<any[] | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [counts, setCounts] = useState<{ newsletter: number | null; biohacker: number | null }>({ newsletter: null, biohacker: null })
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const inboxLoad = useRef(0)
  const reloadCounts = useCallback(async () => {
    const kinds = ['newsletter', 'biohacker'] as const
    const results = await Promise.all(kinds.map(k => supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('kind', k).eq('done', false)))
    setCounts(previous => ({ newsletter: results[0]?.error ? previous.newsletter : results[0]?.count ?? 0, biohacker: results[1]?.error ? previous.biohacker : results[1]?.count ?? 0 }))
  }, [])
  const reload = useCallback(async () => {
    const load = ++inboxLoad.current
    const { data, error } = await supabase.from('submissions').select('*').eq('kind', kind).order('created_at', { ascending: false }).limit(500)
    if (load === inboxLoad.current) { setRows(data || []); if (error) setError('Entries could not be loaded. Please try again.') }
  }, [kind])
  useEffect(() => { void reloadCounts() }, [reloadCounts])
  useEffect(() => { setRows(null); reload() }, [reload])
  const shown = (rows || []).filter((r) => inboxEntryVisible(kind, r.done, showDone))
  const updatePending = (wasDone: boolean) => {
    setPendingCount(count => pendingCountAfterToggle(count, wasDone))
    setCounts(previous => ({ ...previous, [kind]: previous[kind] === null ? null : pendingCountAfterToggle(previous[kind]!, wasDone) }))
  }
  const toggleRead = async (r: any) => {
    setBusy(r.id); setError('')
    const { error } = await supabase.from('submissions').update({ done: !r.done }).eq('id', r.id)
    if (error) setError('This entry could not be updated. Please try again.')
    else { updatePending(r.done); setRows(previous => previous?.map(row => row.id === r.id ? { ...row, done: !r.done } : row) || null) }
    setBusy(null)
  }
  const exportCsv = () => {
    const keys = Array.from(new Set((rows || []).flatMap((r) => Object.keys(r.data))))
    const esc = (s: any) => { let v = String(s ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"` }
    const csv = [['date', ...keys].join(','), ...(rows || []).map((r) => [r.created_at, ...keys.map((k) => r.data[k])].map(esc).join(','))].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${kind}-submissions.csv`; a.click()
  }
  return (
    <section className="adm-card">
      <div className="adm-card-head">
        <div><h2>Inbox</h2><p>Entries from the forms on the site.</p></div>
        <button type="button" className="adm-pill" onClick={exportCsv}>{I.download} Export CSV</button>
      </div>
      <div className="adm-toolbar">
        <div className="adm-seg adm-seg--sm adm-inbox-tabs" aria-label="Inbox sections">
          <button type="button" aria-pressed={kind === 'newsletter'} className={kind === 'newsletter' ? 'is-on' : ''} disabled={!!busy} onClick={() => setKind('newsletter')}>Subscribers <span className="adm-inbox-count" aria-label={`${counts.newsletter ?? 'Loading'} new items`}>{counts.newsletter ?? '…'}</span></button>
          <button type="button" aria-pressed={kind === 'biohacker'} className={kind === 'biohacker' ? 'is-on' : ''} disabled={!!busy} onClick={() => setKind('biohacker')}>Biohackers <span className="adm-inbox-count" aria-label={`${counts.biohacker ?? 'Loading'} new items`}>{counts.biohacker ?? '…'}</span></button>
        </div>
        {kind === 'biohacker' && <label className="adm-check"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show Completed</label>}
      </div>
      {error && <p className="adm-err" role="alert">{error}</p>}
      {!rows ? <p className="adm-hint">Loading…</p> : !shown.length ? <p className="adm-hint">Nothing new here.</p> : (
        <ul className="adm-list">
          {shown.map((r) => (
            <li key={r.id} className={'adm-row adm-row--top' + (kind === 'newsletter' ? (r.done ? ' adm-inbox-read' : ' adm-inbox-unread') : r.done ? ' is-hidden' : '')}>
              <div className="adm-row-main adm-row-static">
                {kind === 'biohacker' ? <>
                  <b><span className="adm-tag">{r.data.action}</span> {r.data.firstName} {r.data.lastName}</b>
                  {r.data.link && <a href={r.data.link} target="_blank" rel="noreferrer noopener" className="adm-link">{r.data.link}</a>}
                  <span className="adm-pre">{r.data.description}</span>
                  <span>From {r.data.name} · <a className="adm-link" href={`mailto:${r.data.email}`}>{r.data.email}</a> · {new Date(r.created_at).toLocaleString()}</span>
                </> : <>
                  <span className={'adm-tag adm-inbox-status' + (r.done ? ' adm-tag--muted' : '')}>{r.done ? 'Read' : 'Unread'}</span>
                  <b>{[r.data.firstName, r.data.lastName].filter(Boolean).join(' ') || r.data.email}</b>
                  <span>{r.data.email}{r.data.phone ? ` · ${r.data.phone}` : ''} · {r.data.source} · {new Date(r.created_at).toLocaleString()}</span>
                  <span>Signup location: {r.data.formLocation || 'Not recorded'}</span>
                </>}
              </div>
              <span className="adm-row-tools">
                <button type="button" className="adm-pill" disabled={!!busy} onClick={() => void toggleRead(r)}>{kind === 'newsletter' ? (r.done ? 'Mark unread' : 'Read') : r.done ? 'Reopen' : <>{I.check} Complete</>}</button>
                <button type="button" className="adm-icon-btn adm-danger" disabled={!!busy} aria-label="Delete" data-tip="Delete this entry" onClick={async () => { if (await askDelete(r.name || r.email || 'this entry', 'This inbox entry is deleted right away and cannot be recovered.')) { setBusy(r.id); setError(''); const { error } = await supabase.from('submissions').delete().eq('id', r.id); if (error) setError('This entry could not be deleted. Please try again.'); else { if (!r.done) updatePending(false); setRows(previous => previous?.filter(row => row.id !== r.id) || null) } setBusy(null) } }}>{I.trash}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/* ---------------- admins ---------------- */

const ROLE_INFO: Record<string, [string, string]> = {
  admin: ['Admin', 'Edits, publishes and manages the team'],
  operator: ['Operator', 'Edits, publishes and views Analytics; cannot change tracking scripts or manage the team'],
  editor: ['Editor', 'Edits and publishes, cannot manage the team'],
  viewer: ['Viewer', 'Can look around, cannot change anything'],
}

function AdminsManager({ email }: { email: string }) {
  const [team, setTeam] = useState<any[] | null>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [add, setAdd] = useState('')
  const [addRole, setAddRole] = useState<'admin' | 'operator' | 'editor' | 'viewer'>('viewer')
  const [err, setErr] = useState('')
  const reload = useCallback(async () => {
    const [a, r] = await Promise.all([
      supabase.rpc('list_team'),
      supabase.from('admin_requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    ])
    setTeam(((a.data as any[]) || []).filter((t) => t.role !== 'revoked')); setRequests(r.data || [])
  }, [])
  useEffect(() => { reload() }, [reload])
  const setRole = async (target: string, role: string) => {
    setErr('')
    const { error } = await supabase.rpc('set_team_role', { target_email: target, new_role: role })
    if (error) setErr(error.message)
    else if (target.toLowerCase() === email.toLowerCase() && role !== 'admin') { location.reload(); return }
    reload()
  }
  const me = email.toLowerCase()
  const sure = (a: any, what: string) => a.email !== me || confirm(`This changes your own access: ${what}. Continue?`)
  const counts = (team || []).reduce<Record<string, number>>((m, t) => ({ ...m, [t.role]: (m[t.role] || 0) + 1 }), {})
  return (
    <>
      {requests.length > 0 && (
        <section className="adm-card">
          <div className="adm-card-head"><div><h2>Access requests</h2><p>People outside the company who signed in and asked for access.</p></div></div>
          <ul className="adm-list">
            {requests.map((r) => (
              <li key={r.user_id} className="adm-row">
                <div className="adm-row-main adm-row-static"><b>{r.name || r.email}</b><span>{r.email} · {new Date(r.created_at).toLocaleDateString()}</span></div>
                <span className="adm-row-tools">
                  <button type="button" className="adm-pill" onClick={() => setRole(r.email, 'viewer')}>Approve as viewer</button>
                  <button type="button" className="adm-pill" onClick={() => setRole(r.email, 'editor')}>Approve as editor</button>
                  <button type="button" className="adm-pill" onClick={() => setRole(r.email, 'operator')}>Approve as operator</button>
                  <button type="button" className="adm-btn" onClick={() => setRole(r.email, 'admin')}>Approve as admin</button>
                  <button type="button" className="adm-pill" onClick={async () => { await supabase.rpc('decline_admin_request', { target_user: r.user_id }); reload() }}>Decline</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="adm-card">
        <div className="adm-card-head"><div><h2>Team and permissions</h2><p>Only the people listed here can open this page; invite someone by email and pick their level. Admins edit, publish, see Analytics and manage the team; operators edit, publish and see Analytics; editors edit and publish; viewers are read-only. Only admins can give access. Anyone else who signs in can only send an access request. To bring a removed person back, invite them by email again.</p></div></div>
        <div className="adm-role-legend">
          {(['admin', 'operator', 'editor', 'viewer'] as const).map((k) => <div key={k}><b>{ROLE_INFO[k]?.[0]} <span>{counts[k] || 0}</span></b><p>{ROLE_INFO[k]?.[1]}</p></div>)}
        </div>
        <form className="adm-toolbar" onSubmit={(e) => { e.preventDefault(); if (add.trim()) { setRole(add.trim(), addRole); setAdd('') } }}>
          <input className="adm-field adm-search" type="email" placeholder="Invite by email: name@example.com" value={add} onChange={(e) => setAdd(e.target.value)} maxLength={255} />
          <div className="adm-seg adm-seg--sm">
            <button type="button" className={addRole === 'viewer' ? 'is-on' : ''} onClick={() => setAddRole('viewer')}>Viewer</button>
            <button type="button" className={addRole === 'editor' ? 'is-on' : ''} onClick={() => setAddRole('editor')}>Editor</button>
            <button type="button" className={addRole === 'operator' ? 'is-on' : ''} onClick={() => setAddRole('operator')}>Operator</button>
            <button type="button" className={addRole === 'admin' ? 'is-on' : ''} onClick={() => setAddRole('admin')}>Admin</button>
          </div>
          <button type="submit" className="adm-btn">{I.plus} Give access</button>
        </form>
        {err && <p className="adm-err">{err}</p>}
        {!team ? <p className="adm-hint">Loading…</p> : (
          <ul className="adm-list">
            {team.map((a) => {
              return (
                <li key={a.email} className="adm-row">
                  <span className="adm-thumb adm-thumb--round">{a.avatar ? <Img src={a.avatar} alt="" referrerPolicy="no-referrer" /> : (a.name || a.email)[0].toUpperCase()}</span>
                  <div className="adm-row-main adm-row-static">
                    <b>{a.name || a.email}{a.email === me ? ' (you)' : ''}</b>
                    <span>{a.email} · {a.last_sign_in_at ? `last signed in ${new Date(a.last_sign_in_at).toLocaleDateString()}` : 'has not signed in yet'}</span>
                  </div>
                  <span className="adm-row-tools">
                    {(
                      <>
                        <div className="adm-seg adm-seg--sm" role="group" aria-label={`Role for ${a.email}`}>
                          {(['viewer', 'editor', 'operator', 'admin'] as const).map((k) => (
                            <button key={k} type="button" className={a.role === k ? 'is-on' : ''} data-tip={ROLE_INFO[k]?.[1]}
                              onClick={() => a.role !== k && (k === 'admin' || sure(a, k === 'operator' ? 'you will no longer be able to manage the team or change tracking scripts' : k === 'editor' ? 'you will no longer be able to manage the team or see Analytics' : 'you will no longer be able to edit or manage the team')) && setRole(a.email, k)}>{ROLE_INFO[k]?.[0]}</button>
                          ))}
                        </div>
                        <button type="button" className="adm-pill adm-danger adm-remove" aria-label={`Remove ${a.email}`}
                          onClick={() => confirm(a.email === me ? 'Remove yourself from the admin panel? You will lose access.' : `Remove ${a.email} from the admin panel?`) && setRole(a.email, 'revoked')}>Remove</button>
                      </>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
