import { Fragment, useEffect, useLayoutEffect } from 'react'
import { Outlet, createFileRoute } from '@tanstack/react-router'
import { useLocation, useNavigationType } from '../lib/hubRouter'
import { PlayerProvider } from '../components/Player'
import { TopNav, Footer } from '../components/chrome'
import { startGoogleAnalytics } from '../lib/googleAnalytics'
import { startGoogleTagManager } from '../lib/googleTagManager'
import { startHyros } from '../lib/hyros'
import { startYespo } from '../lib/yespo'
import { checkForNewContent } from '../lib/remote'
import { applyWaitingContent, useContentVersion } from '../lib/liveContent'
import { trackPageTime } from '../lib/pageTime'
import { beginTrafficArrival } from '../lib/trafficSource'
import { recordPageView, recordRankingView, refreshTopicRanking } from '../lib/topicRanking'
import { recordBasicPageView } from '../lib/basicPageViews'

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
})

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

function PublicLayout() {
  const { key, pathname, search } = useLocation()
  useLayoutEffect(() => { beginTrafficArrival(pathname) }, [pathname])
  // Pages show what is already loaded at once; each switch also checks for newer
  // content in the background, and the page redraws in place when it arrives.
  useEffect(() => {
    const stopAnalytics = startGoogleAnalytics()
    const stopTags = startGoogleTagManager()
    return () => { stopAnalytics(); stopTags() }
  }, [])
  useEffect(() => startHyros(), [])
  useEffect(() => startYespo(), [])
  const contentVersion = useContentVersion()
  useEffect(() => { applyWaitingContent(); checkForNewContent() }, [key])
  useEffect(() => {
    void refreshTopicRanking()
    if (!new URLSearchParams(search).has('preview')) {
      recordBasicPageView(pathname, key)
      void recordRankingView(pathname, key)
      recordPageView(pathname)
    }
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
      <TopNav />
      <main id="main">
        <Fragment key={contentVersion}><Outlet /></Fragment>
      </main>
      <Footer />
    </PlayerProvider>
  )
}
