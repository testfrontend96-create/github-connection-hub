import { Fragment, useEffect, useLayoutEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { PlayerProvider } from './components/Player'
import { TopNav, Footer } from './components/chrome'
import { useFavicon } from './lib/favicon'
import Seo from './components/Seo'
import { startGoogleAnalytics } from './lib/googleAnalytics'
import { checkForNewContent } from './lib/remote'
import { applyWaitingContent, useContentVersion } from './lib/liveContent'
import { trackPageTime } from './lib/pageTime'
import { beginTrafficArrival } from './lib/trafficSource'
import { recordPageView, recordRankingView, refreshTopicRanking } from './lib/topicRanking'
import Home from './pages/Home'
import Topic from './pages/Topic'
import KnowledgeBase from './pages/KnowledgeBase'
import Entity from './pages/Entity'
import Blog from './pages/Blog'
import Article from './pages/Article'
import Podcast from './pages/Podcast'
import Episode from './pages/Episode'
import Biohackers from './pages/Biohackers'
import Profile from './pages/Profile'
import Social from './pages/Social'
import Problem from './pages/Problem'
import Simple from './pages/Simple'
import NotFound from './pages/NotFound'
import './admin/admin.css'

function ScrollToTop() {
  const { pathname, key } = useLocation()
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])
  useLayoutEffect(() => {
    if (pathname === '/blog' && navigationType === 'POP') return
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, key, navigationType])
  return null
}

function LegacyHowTo() {
  const { hash } = useLocation()
  return <Navigate replace to={`/knowledge-base?type=howto${hash}`} />
}

function LegacyProblem() {
  const { pathname, search, hash } = useLocation()
  return <Navigate replace to={`${pathname.replace(/^\/problems\//, '/interests/')}${search}${hash}`} />
}

const Admin = lazy(() => import('./admin/Admin'))

function AdminLoading() {
  return (
    <main className="adm adm-center" role="status" aria-live="polite">
      <div className="adm-access">
        <span className="adm-example-spinner" aria-hidden="true" />
        <h1>Loading administration…</h1>
        <p>One moment.</p>
      </div>
    </main>
  )
}

function PublicLayout() {
  const { key, pathname, search } = useLocation()
  useLayoutEffect(() => { beginTrafficArrival(pathname) }, [pathname])
  // Pages show what is already loaded at once; each switch also checks for newer
  // content in the background, and the page redraws in place when it arrives.
  useEffect(() => { startGoogleAnalytics() }, [])
  const contentVersion = useContentVersion()
  useEffect(() => { applyWaitingContent(); checkForNewContent() }, [key])
  useEffect(() => {
    void refreshTopicRanking()
    if (!new URLSearchParams(search).has('preview')) { void recordRankingView(pathname, key); recordPageView(pathname) }
  }, [key, pathname, search])
  // One timed visit per page: filter and search changes on the same page keep the same visit.
  const isPreview = new URLSearchParams(search).has('preview')
  useEffect(() => (isPreview ? undefined : trackPageTime(pathname)), [pathname, isPreview])
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') void refreshTopicRanking() }
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [])
  return (
    <PlayerProvider>
      <ScrollToTop />
      <Seo />
      <TopNav />
      <main id="main">
        <Fragment key={contentVersion}><Outlet /></Fragment>
      </main>
      <Footer />
    </PlayerProvider>
  )
}

export default function App() {
  const { key } = useLocation()
  useFavicon()
  return (
    <Routes>
      <Route path="/admin" element={<Suspense fallback={<AdminLoading />}><Admin /></Suspense>} />
      <Route path="/admin/*" element={<Suspense fallback={<AdminLoading />}><Admin /></Suspense>} />
      <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/topics/:slug" element={<Topic />} />
          <Route path="/knowledge-base" element={<KnowledgeBase />} />
          <Route path="/knowledge/:slug" element={<Entity />} />
          <Route path="/blog" element={<Blog key={key} />} />
          <Route path="/articles/:slug" element={<Article />} />
          <Route path="/podcast" element={<Podcast />} />
          <Route path="/podcast/:slug" element={<Episode />} />
          <Route path="/biohackers" element={<Biohackers />} />
          <Route path="/biohackers/:slug" element={<Profile />} />
          <Route path="/social" element={<Social />} />
          <Route path="/faq" element={<Navigate replace to="/knowledge-base?type=faq" />} />
          <Route path="/interests/:slug" element={<Problem />} />
          <Route path="/problems/:slug" element={<LegacyProblem />} />
          <Route path="/reports" element={<Simple which="reports" />} />
          <Route path="/howto" element={<LegacyHowTo />} />
          <Route path="/about" element={<Simple which="about" />} />
          <Route path="/search" element={<Simple which="search" />} />
          <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
