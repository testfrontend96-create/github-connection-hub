import { useEffect, useLayoutEffect } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { getNavigationType } from '../lib/hubRouter'
import { readPageScroll, savePageScroll } from '../lib/pageScroll'

export function ScrollMemory() {
  // location changes as soon as a link is clicked, while the old page can
  // still be visible. Only move the viewport once the destination is rendered.
  const location = useRouterState({ select: (state) => state.resolvedLocation ?? state.location })
  const pathname = location.pathname
  const key = location.state.__TSR_key ?? location.state.key ?? pathname + location.searchStr
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])
  useLayoutEffect(() => {
    const savedY = getNavigationType() === 'POP' ? readPageScroll(sessionStorage, key) : undefined
    const top = savedY ?? 0
    window.scrollTo({ top, behavior: 'instant' })
    const frame = requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [pathname, key])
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