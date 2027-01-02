import { Fragment, useEffect, useLayoutEffect } from 'react'
import { Outlet, createFileRoute } from '@tanstack/react-router'
import { useLocation, useNavigationType } from '../lib/hubRouter'
import { PlayerProvider } from '../components/Player'
import { TopNav, Footer } from '../components/chrome'
import { startInstalledTracking } from '../lib/trackingScripts'
import { checkForNewContent } from '../lib/remote'
import { applyWaitingContent, useContentVersion } from '../lib/liveContent'
import { trackPageTime } from '../lib/pageTime'
import { beginTrafficArrival } from '../lib/trafficSource'
import { recordPageView, recordRankingView, refreshTopicRanking } from '../lib/topicRanking'
import { recordBasicPageView } from '../lib/basicPageViews'
import { readPageScroll, savePageScroll } from '../lib/pageScroll'
import { startHubLinkTracking } from '../lib/hubLinkTracking'

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
})

function ScrollMemory() {
  const { pathname, key } = useLocation()
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])
  useLayoutEffect(() => {
    const savedY = navigationType === 'POP' ? readPageScroll(sessionStorage, key) : undefined
    const top = savedY ?? 0
    window.scrollTo({ top, behavior: 'instant' })
    // Let the newly rendered page finish its first layout before restoring again.
    const frame = requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [pathname, key, navigationType])
  useEffect(() => {
    const remember = () => savePageScroll(sessionStorage, key, window.scrollY)
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', remember)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', remember)
    }
  }, [key, pathname])
  return null
}

function PublicLayout() {
  const { key, pathname, search } = useLocation()
  useLayoutEffect(() => { beginTrafficArrival(pathname) }, [pathname])
  // Pages show what is already loaded at once; each switch also checks for newer
  // content in the background, and the page redraws in place when it arrives.
  useEffect(() => startInstalledTracking(), [])
  useEffect(() => pathname === '/' ? startHubLinkTracking() : undefined, [pathname])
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
      <ScrollMemory />
      <TopNav />
      <main id="main">
        <Fragment key={contentVersion}><Outlet /></Fragment>
      </main>
      <Footer />
    </PlayerProvider>
  )
}
